# Part 3: Compatibility, Search and Products

## API (all public, no login needed)

| Method and path | What it does | FR |
|---|---|---|
| GET /api/vehicles/makes | List of makes | FR6 |
| GET /api/vehicles/models?make=Toyota | Models of a make | FR6 |
| GET /api/vehicles/years?make=Toyota&model=Corolla | Years, each with its vehicleId | FR6 |
| GET /api/parts?vehicleId=ID | Only parts that FIT the vehicle (default) | FR5, FR6 |
| GET /api/parts?vehicleId=ID&onlyCompatible=false | ALL parts, each with `fits: true/false` | FR5 |
| GET /api/parts?q=brake&category=Brakes&shop=Remera&minPrice=1000&maxPrice=30000&inStock=true&sort=priceAsc&page=1 | Search and filter | FR7 |
| GET /api/parts/:id?vehicleId=ID | Product details + compatible vehicles + seller + fits | FR8 |
| GET /api/parts/:id/fit?vehicleId=ID | Yes/no fit check (the chatbot reuses it in Part 4) | FR5 |
| GET /api/parts/meta | Categories, shops, price range for the filters | FR7 |

## How compatibility works (for the defense)
One `Compatibility` document = one link (part, vehicle). A unique index stops duplicates, and an index on `vehicle` makes "all parts for this vehicle" fast.
Year selection picks the vehicle generation that covers the year, so the user never has to know generation codes.

## Test cases for Chapter 4

| ID | Test | Steps | Expected |
|---|---|---|---|
| TC-C1 | Only compatible parts | Select Toyota > Corolla > 2010. Open /parts | Only parts linked to Corolla 2009-2013 appear (e.g. front shock absorber, side mirror). Honda Fit parts do NOT appear |
| TC-C2 | FITS / DOES NOT FIT everywhere | Select Honda > Fit > 2005. Untick "Show only parts that fit" | All 30 parts appear. Honda Fit parts show FITS, the rest show DOES NOT FIT |
| TC-C3 | Year decides the part | Select Toyota > Corolla > 2005. Search "side mirror" | No result (the mirror fits only 2009-2013). Change year to 2010: the mirror appears |
| TC-C4 | Product page fit | Open the "Starter motor" page with Honda Fit 2010 selected | FITS badge, stock shows "Out of stock" |
| TC-S1 | Search by OEM | Type 90915-YZZE1 | The Toyota oil filter is returned |
| TC-S2 | Search in Kinyarwanda | Type "feri" | Brake parts are returned |
| TC-S3 | Price filter | Min 10000, Max 30000 | Every result price is between 10,000 and 30,000 RWF |
| TC-S4 | Bad input | /api/parts?category[$ne]=Body | 400 VALIDATION_ERROR (NoSQL injection blocked) |
| TC-S5 | Slow network | Chrome DevTools > Network > Slow 3G, open /parts | Skeleton cards show, then results; no crash |
