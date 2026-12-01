# Part 2: Code review

I reviewed both samples the way I would review a colleague's pull request: every problem I found,
why it matters, ranked by severity, and how I would fix it.

Severity levels used below:

- **Critical:** a security hole, lost data or wrong data. Must be fixed before merge.
- **High:** will cause outages or serious slowness under real load.
- **Medium:** incorrect in edge cases, or makes the code hard to operate.
- **Low:** maintainability and API quality.

---

## Sample 1: `OrdersController` (C#)

### Summary

I would not approve this pull request. It has a SQL injection hole on a connection that logs in as
`sa`, a production password in source control, and a `Create` action that reports success when
saving failed. Any one of those blocks the merge on its own.

Before anything else, the password in this file needs action outside the code: **rotate the `sa`
password now**, because it has been in source control, and check the database logs for signs that
the injection has already been used.

### Problems, most severe first

| # | Severity | Problem | Why it matters |
| --- | --- | --- | --- |
| 1 | Critical | **SQL injection.** `customer` is concatenated into the SQL text. | A caller can send `' OR 1=1 --` to read every order, or `'; DROP TABLE Orders; --` to destroy data. Because the connection uses `sa` (problem 2), the attacker gets full control of the SQL Server, not just this table. |
| 2 | Critical | **Hard-coded production credentials, and they are for `sa`.** | Everyone with access to the repository, its history, a build log or a decompiled DLL has the production administrator password. `sa` breaks least privilege: the application only needs to read and write a few tables. The connection string also cannot differ per environment. |
| 3 | Critical | **`Create` swallows every exception and returns `200 OK`.** | When the save fails (constraint violation, timeout, database down), the caller is told the order was created. The order is silently lost and nothing is logged, so nobody finds out until a customer complains. |
| 4 | Critical | **No authentication or authorization** is visible on the controller. | Unless a global policy exists elsewhere, anyone who can reach the API can read any customer's orders by name and create orders. |
| 5 | High | **Over-posting.** `Create` binds the request body straight to the `Order` entity. | The client controls every property of the entity, including ones it must never set, such as `Id` or `Tax`, and it can post a `Total` that matches nothing that was ordered. `[ApiController]` rejects malformed JSON, but nothing checks the values: a negative total or an empty customer name is saved. |
| 6 | High | **Nothing is disposed.** `SqlConnection`, `SqlCommand`, `SqlDataReader`, the `ShopDbContext` and each `HttpClient` are never closed. | Connections return to the pool only when the garbage collector gets to them. Under load, or whenever an exception is thrown mid-loop, the pool runs out and every request starts failing with timeouts. |
| 7 | High | **A new `HttpClient` per row.** | Each instance has its own connection pool and none is ever disposed, so every row leaves an open connection behind until the garbage collector finalises it. A search that returns many rows can exhaust the machine's sockets. `HttpClient` is meant to be shared, through `IHttpClientFactory`. |
| 8 | High | **`.Result` blocks a thread on an async call**, and all database calls are synchronous. | Each request holds a thread-pool thread for its whole duration. Under load the pool is starved and the whole service slows down, not just this endpoint. |
| 9 | High | **One HTTP call per order, one after another, while the reader and connection are open** (an N+1 pattern across the network). | Response time grows linearly with the number of rows: 500 orders at 100 ms each is 50 seconds. The database connection is held for all of it. The only timeout is `HttpClient`'s default of 100 seconds per call, so one slow tax call hangs the request, and one failed call fails the whole search. |
| 10 | Medium | **No paging and `SELECT *`.** | A customer with many orders produces an unbounded response, and problem 9 multiplies it. `SELECT *` reads every column although only two are used, and it breaks quietly when the table changes. |
| 11 | Medium | **Fragile parsing.** `decimal.Parse(rate)` uses the server's culture, and `(int)reader["Id"]` and `(decimal)reader["Total"]` throw on `NULL`. | On a server with a German or French culture, `"12.50"` is read as 1250 or throws. An unexpected response body from the tax service throws a `FormatException`. A wrong tax amount is a money bug. |
| 12 | Medium | **`new ShopDbContext()` instead of dependency injection.** | The context ignores the application's configuration, has no managed lifetime, and cannot be replaced in tests. The same goes for `new SqlConnection` and `new HttpClient`: the controller cannot be unit tested. |
| 13 | Medium | **No `CancellationToken`.** | When the client disconnects, the server keeps querying and calling the tax service for nothing. |
| 14 | Medium | **Naming hides the meaning.** A variable called `rate` is stored in `Tax`. | It is unclear whether the tax service returns a rate or an amount. If it is a rate, every order shows the wrong tax. |
| 15 | Low | **Wrong HTTP semantics.** `Create` returns `200` with no body instead of `201` with the new order. There are no validation rules, so input that is well-formed but wrong never produces a `400`. | Clients cannot learn the id of what they created, and cannot tell a bad request from a server failure. |
| 16 | Low | **The entity is the API contract.** `Search` returns `List<Order>`, with only `Id`, `Total` and `Tax` filled in. | Every other property of `Order` is serialised with a default value (`null`, `0`), which looks like real data to a client. Every column added to the table is exposed automatically, and the database cannot change without breaking the API. |
| 17 | Low | **Everything is in the controller,** and it mixes raw ADO.NET with EF Core. | Data access, an external call and business logic in one method are hard to read, test and reuse. Two data-access styles for one table double the maintenance. |
| 18 | Low | **A customer name in the query string.** | Personal data ends up in access logs and browser history. Worth a conversation: searching by customer id avoids it. |
| 19 | Low | **The tax service URL is hard-coded.** | It cannot differ between development, test and production, and changing it needs a new release. |

One design question for the author, beyond the bugs: **should tax be looked up at read time at
all?** If the tax service's answer for an order can change, old orders will show a different tax
tomorrow than today. I would expect tax to be calculated once, when the order is created, and
stored on the order. That also removes problems 7, 8, 9 and 11 completely. The rewrite below keeps
the read-time lookup, because I do not know the reason for it, but I would raise this in the review.

### How I would fix it

- **1:** Use EF Core (or a parameterised `SqlCommand`), so the customer name is always sent as a parameter.
- **2:** Read the connection string from configuration. In production it comes from a secret store such as Azure Key Vault, or better, use a managed identity so there is no password. Give the application a login that can only read and write its own tables.
- **3:** Remove the `try`/`catch`. Let the exception reach the global exception handler, which logs it and returns a `500` ProblemDetails response.
- **4:** Add `[Authorize]` with a policy per action.
- **5, 15, 16:** Accept a `CreateOrderRequest` with only the fields a client may set, validate it, and return `201 Created` with a response model.
- **6, 12:** Inject `ShopDbContext`. The container creates one per request and disposes it.
- **7, 8, 9, 13, 19:** Use a typed `HttpClient` from `IHttpClientFactory`, with its base address from configuration, a short timeout and a resilience policy. Make everything `async` and pass the `CancellationToken`. Finish the database query first, then call the tax service concurrently for one page of orders.
- **10:** Select only the needed columns and add paging with a maximum page size.
- **11:** Parse with `CultureInfo.InvariantCulture` and handle an unexpected value explicitly.
- **14:** Confirm with the tax service's owner what it returns, and name the variable after that. The rewrite assumes an amount and calls it `tax`.
- **17:** Move the work into a service. The controller only translates between HTTP and the service.
- **18:** Search by customer id instead of by name. The rewrite keeps the name so that existing clients still work, and I would plan the change with them.

### Rewritten version

Assumptions:

- `Order` has `Id`, `CustomerName`, `Total` and `Tax`, and the tax service returns a plain decimal
  number such as `12.50`, which is an amount.
- The client may send `Total`, because the sample has no order lines to calculate it from. With order
  lines, the server should calculate it.
- `TaxService:BaseUrl` ends with a slash, for example `https://api.example.com/`. Without it, a
  relative path replaces the last segment of the base address.
- `ShopDbContext` gets a constructor that takes `DbContextOptions<ShopDbContext>`. The sample's
  parameterless `new ShopDbContext()` cannot be configured by the container.
- Authentication (for example JWT bearer) is already configured, with two authorization policies,
  `Orders.Read` and `Orders.Create`. What those policies require depends on the identity provider,
  so I have not invented it here.
- A global exception handler with `AddProblemDetails()` is in place.

```csharp
// ----- Contracts: what the API accepts and returns. The EF entity never crosses this boundary. -----

public sealed record OrderResponse(int Id, decimal Total, decimal Tax);

public sealed record OrderCreatedResponse(int Id);

public sealed record OrderSearchQuery
{
    public const int MaxPageSize = 50;

    [Required(ErrorMessage = "Customer is required.")]
    [StringLength(200)]
    public string Customer { get; init; } = string.Empty;

    [Range(1, 10_000)]
    public int Page { get; init; } = 1;

    [Range(1, MaxPageSize)]
    public int PageSize { get; init; } = 20;
}

public sealed record CreateOrderRequest
{
    [Required(ErrorMessage = "Customer name is required.")]
    [StringLength(200)]
    public string CustomerName { get; init; } = string.Empty;

    [Range(0.01, 10_000_000)]
    public decimal Total { get; init; }
}

// ----- Controller: translates between HTTP and the service, nothing else. -----

[ApiController]
[Route("api/orders")]
public sealed class OrdersController(OrderService orderService) : ControllerBase
{
    [HttpGet("search")]
    [Authorize(Policy = "Orders.Read")]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> Search(
        [FromQuery] OrderSearchQuery query,
        CancellationToken cancellationToken)
    {
        // [ApiController] has already returned 400 ProblemDetails if the query was invalid.
        return Ok(await orderService.SearchAsync(query, cancellationToken));
    }

    [HttpPost]
    [Authorize(Policy = "Orders.Create")]
    public async Task<ActionResult<OrderCreatedResponse>> Create(
        CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        // No try/catch: a failed save must not look like success. The global exception handler
        // logs the exception and returns a 500 ProblemDetails response.
        // Once a GET /api/orders/{id} endpoint exists, this should also send its URL in a
        // Location header (CreatedAtAction).
        var created = await orderService.CreateAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, created);
    }
}

// ----- Service: the use cases. -----

public sealed class OrderService(ShopDbContext dbContext, ITaxClient taxClient, ILogger<OrderService> logger)
{
    public async Task<IReadOnlyList<OrderResponse>> SearchAsync(
        OrderSearchQuery query,
        CancellationToken cancellationToken)
    {
        // Create stores the name trimmed, so the search trims it too.
        var customerName = query.Customer.Trim();

        // EF Core sends the customer name as a SQL parameter, so it can never run as SQL.
        // Only the two needed columns are read, and only one page of rows.
        var orders = await dbContext.Orders
            .AsNoTracking()
            .Where(order => order.CustomerName == customerName)
            .OrderByDescending(order => order.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(order => new { order.Id, order.Total })
            .ToListAsync(cancellationToken);

        // The query has finished and released its connection before any HTTP call starts.
        // The lookups run concurrently, and the page size caps how many run at once.
        var taxes = await Task.WhenAll(
            orders.Select(order => taxClient.GetTaxAsync(order.Id, cancellationToken)));

        return orders
            .Select((order, index) => new OrderResponse(order.Id, order.Total, taxes[index]))
            .ToList();
    }

    public async Task<OrderCreatedResponse> CreateAsync(
        CreateOrderRequest request,
        CancellationToken cancellationToken)
    {
        // Only fields the client is allowed to set are copied. Id and Tax cannot be posted.
        var order = new Order
        {
            CustomerName = request.CustomerName.Trim(),
            Total = request.Total,
        };

        dbContext.Orders.Add(order);
        await dbContext.SaveChangesAsync(cancellationToken);

        logger.LogInformation("Order {OrderId} created", order.Id);
        return new OrderCreatedResponse(order.Id);
    }
}

// ----- Tax service client: one shared, pooled HttpClient with a timeout and retries. -----

public interface ITaxClient
{
    Task<decimal> GetTaxAsync(int orderId, CancellationToken cancellationToken);
}

public sealed class TaxClient(HttpClient httpClient) : ITaxClient
{
    public async Task<decimal> GetTaxAsync(int orderId, CancellationToken cancellationToken)
    {
        // Throws HttpRequestException on a non-success status code.
        var body = await httpClient.GetStringAsync($"tax/{orderId}", cancellationToken);

        // Invariant culture: the server's regional settings must not change how "12.50" is read.
        if (!decimal.TryParse(body, NumberStyles.Number, CultureInfo.InvariantCulture, out var tax))
        {
            throw new InvalidOperationException(
                $"The tax service returned an unexpected value for order {orderId}.");
        }

        return tax;
    }
}

// ----- Program.cs: configuration and lifetimes in one place. -----

// The connection string comes from configuration: user secrets locally, a secret store or a managed
// identity in production. The login is a least-privilege application account, never sa.
builder.Services.AddDbContext<ShopDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("Shop")));

builder.Services
    .AddHttpClient<ITaxClient, TaxClient>(client =>
    {
        var baseUrl = builder.Configuration["TaxService:BaseUrl"]
            ?? throw new InvalidOperationException("TaxService:BaseUrl is not configured.");
        client.BaseAddress = new Uri(baseUrl);
    })
    .AddStandardResilienceHandler(); // Timeouts, retries with backoff and a circuit breaker.

builder.Services.AddScoped<OrderService>();
builder.Services.AddProblemDetails();
```

What I would still want before calling this finished:

- A decision on the tax question above. If the lookup stays, a failed tax call should return a
  clear `503` rather than a generic `500`, and the tax service should offer a batch endpoint.
- Tests: a search with an injection string returns no rows and harms nothing; a failed save returns
  `500` and not `200`; a client cannot set `Id` or `Tax` when creating an order.

---

## Sample 2: the 2025 orders report (SQL Server)

```sql
SELECT *
FROM Orders o, Customers c
WHERE o.CustomerId = c.Id
  AND YEAR(o.OrderDate) = 2025
  AND c.Name LIKE '%' + @name + '%'
  AND o.Id NOT IN (SELECT OrderId FROM Refunds)
ORDER BY o.OrderDate DESC;
```

### Summary

The query is slow mainly because two of its filters cannot use an index, so SQL Server reads all
20 million orders. But the most serious problem is not speed: `NOT IN` can make the report return
**no rows at all** without any error.

### Problems, most severe first

| # | Severity | Problem | Why it matters |
| --- | --- | --- | --- |
| 1 | Critical | **`NOT IN` with a subquery that can return `NULL`.** | If a single row in `Refunds` has a `NULL` `OrderId`, `o.Id NOT IN (...)` is never true and the report is empty. Wrong results on a report are worse than slow results, because nobody gets an error. Even when the column has no `NULL`s but is declared nullable, SQL Server must add extra work to the plan to handle the possibility. |
| 2 | High | **`YEAR(o.OrderDate) = 2025` wraps the column in a function.** | SQL Server cannot seek an index on `OrderDate` for this predicate (it is not "sargable"). It must compute `YEAR()` for all 20 million rows. This is the main reason the query is slow. |
| 3 | High | **`LIKE '%' + @name + '%'` starts with a wildcard.** | An index on `Name` is sorted by the start of the name, so a search for text in the middle must scan every customer. It also behaves badly at the edges: a `NULL` `@name` returns nothing, an empty `@name` matches every customer and returns the whole year, and `%`, `_` or `[` typed by a user act as wildcards. |
| 4 | High | **No limit on the result, plus a sort.** | "All 2025 orders" for a common name can be millions of rows. They must all be sorted (a large memory grant, possibly spilling to tempdb) and sent to a page that cannot display them. |
| 5 | Medium | **`SELECT *` across two tables.** | Every column of both tables is read and sent, including two columns both called `Id`. No index can cover the query, so SQL Server does a key lookup per row. A new column in either table silently changes the report. |
| 6 | Medium | **The plan is cached for the first `@name` it sees.** | A plan built for a rare name is poor for a common one and the other way round, so the report is fast on some days and slow on others (parameter sniffing). |
| 7 | Low | **Old-style comma join.** | The join condition sits in the `WHERE` clause among the filters. If someone removes that line by mistake, the query becomes a cross join of 20 million rows times every customer. |
| 8 | Low | **The sort order is not deterministic.** | Orders with the same `OrderDate` can come back in a different order each time, which breaks paging once it is added. |
| 9 | Low | **The year is hard-coded,** and there are no schema prefixes. | The query needs editing every January. Passing a date range as parameters fixes that. Writing `dbo.` avoids ambiguity. |

### The rewrite

```sql
-- Parameters: @name, @fromDate, @toDate (for 2025: '2025-01-01' and '2026-01-01'),
--             @pageSize, and the last row of the previous page (@lastOrderDate, @lastOrderId).

-- The sample does not show the tables, so the selected columns are examples (I assume Orders
-- has a Total). The real list is whatever the report page displays.

-- The application validates @name (not null, at least 3 characters) and escapes \ % _ [
-- so that they are matched literally.

SELECT TOP (@pageSize)
       o.Id,
       o.OrderDate,
       o.Total,
       c.Id   AS CustomerId,
       c.Name AS CustomerName
FROM dbo.Orders AS o
INNER JOIN dbo.Customers AS c
        ON c.Id = o.CustomerId
WHERE o.OrderDate >= @fromDate
  AND o.OrderDate <  @toDate
  AND c.Name LIKE '%' + @name + '%' ESCAPE '\'
  AND NOT EXISTS (SELECT 1 FROM dbo.Refunds AS r WHERE r.OrderId = o.Id)
  -- Keyset paging: continue after the last row of the previous page.
  AND (@lastOrderDate IS NULL
       OR (o.OrderDate <= @lastOrderDate
           AND (o.OrderDate < @lastOrderDate OR o.Id < @lastOrderId)))
ORDER BY o.OrderDate DESC, o.Id DESC
OPTION (RECOMPILE);
```

What changed and why:

- **A date range instead of `YEAR()`** (problem 2). `>= start AND < next start` can seek an index on
  `OrderDate`, and it is correct whether the column is `date`, `datetime` or `datetime2`. `BETWEEN`
  with `'2025-12-31'` would miss orders placed during the last day.
- **`NOT EXISTS` instead of `NOT IN`** (problem 1). It gives the right answer when `OrderId` is
  `NULL`, and SQL Server runs it as an efficient anti-join.
- **Named columns** (problem 5), which also makes a covering index possible.
- **An explicit `INNER JOIN`** (problem 7).
- **Paging with a tie-breaker** (problems 4 and 8). With a matching index, SQL Server reads rows
  already in order and stops after one page instead of sorting the whole year. I used keyset paging
  rather than `OFFSET` because `OFFSET` still reads and discards all the skipped rows, which gets
  slow on deep pages. If the report really needs every row (an export, say), I would stream it in
  the same order without paging.
- **`OPTION (RECOMPILE)`** (problem 6). A report page runs rarely compared with how much its best
  plan varies with `@name`, so compiling each time is a good trade. It also lets SQL Server drop the
  `@lastOrderDate IS NULL` branch.
- **The name filter** (problem 3) still starts with a wildcard, because the requirement is "name
  contains". See the options below.
- **Parameters for the period and `dbo.` prefixes** (problem 9), so the report works for any year and
  always reads the intended tables.

### Indexes I would consider

I would decide these by looking at the actual execution plan and `SET STATISTICS IO, TIME ON`
before and after, not by guessing. In order of expected benefit:

```sql
-- 1. Lets the NOT EXISTS check seek instead of scanning Refunds.
--    Make it UNIQUE if an order can have at most one refund.
CREATE INDEX IX_Refunds_OrderId ON dbo.Refunds (OrderId);

-- 2. For a search that matches few customers: seek each customer's orders, already limited
--    to the date range, without touching the table.
CREATE INDEX IX_Orders_CustomerId_OrderDate
    ON dbo.Orders (CustomerId, OrderDate DESC)
    INCLUDE (Total);

-- 3. For a search that matches many customers: read 2025 in display order and stop after one page.
CREATE INDEX IX_Orders_OrderDate
    ON dbo.Orders (OrderDate DESC, Id DESC)
    INCLUDE (CustomerId, Total);

-- 4. A narrow index for the name scan. A leading-wildcard LIKE still scans, but it scans this
--    small index rather than the whole Customers table.
CREATE INDEX IX_Customers_Name ON dbo.Customers (Name);
```

Indexes 2 and 3 serve two different plans, and each index slows down every insert into a
20-million-row table. I would measure both and might keep only one.

### The "contains" search

No ordinary index can seek for text in the middle of a string. Options, cheapest first:

1. **Ask whether "starts with" is enough.** `LIKE @name + '%'` can seek `IX_Customers_Name`.
   This is often what users actually want.
2. **Accept the scan of `Customers`.** It is far smaller than `Orders`. With index 4 and a minimum
   term length it may be fast enough, and it is the simplest option.
3. **Split the query in two.** First put the matching customer ids into a temp table, then join
   that to `Orders`. SQL Server then knows how many customers matched and chooses the right plan
   for the expensive part.
4. **Full-text search** (`CONTAINS`) if the search is by whole words or word prefixes. It does not
   find arbitrary text in the middle of a word, so it changes behaviour slightly.

### Other things I would check

- **Data types.** `@name` must have the same type as `Customers.Name`. An `nvarchar` parameter
  against a `varchar` column can force a conversion of the column and prevent index use.
- **Refunds as a column.** If "not refunded" is asked often, a `RefundedAt` column on `Orders`
  with a filtered index (`WHERE RefundedAt IS NULL`) removes the anti-join entirely.
- **Reporting load on the transactional database.** A big report can block order processing. I would
  enable read committed snapshot isolation or run reports against a read replica. If this report
  grows into real analytics, a nonclustered columnstore index on `Orders` suits that workload.
- **Statistics** on `OrderDate` must be up to date, since new orders always land at the end of the range.
