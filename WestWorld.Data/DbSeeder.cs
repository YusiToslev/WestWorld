using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using WestWorld.Data.Entities;

namespace WestWorld.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<WestWorldDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        await context.Database.MigrateAsync();

        // 1. Seed Roles
        string[] roles = ["Administrator", "Employee", "Client"];
        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        // 2. Seed Users
        var admin = await SeedUserAsync(userManager, "admin@westworld.bg", "Admin123!", "Wyatt", "Earp", "+359888100001", "Administrator");
        var employee = await SeedUserAsync(userManager, "employee@westworld.bg", "Employee123!", "Doc", "Holliday", "+359888100002", "Employee");
        var arthur = await SeedUserAsync(userManager, "client@westworld.bg", "Client123!", "Arthur", "Morgan", "+359888200001", "Client");
        var sadie = await SeedUserAsync(userManager, "sadie@westworld.bg", "Client123!", "Sadie", "Adler", "+359888200002", "Client");
        var john = await SeedUserAsync(userManager, "john@westworld.bg", "Client123!", "John", "Marston", "+359888200003", "Client");

        // Skip catalog & transactional seeding if already populated
        if (await context.Categories.AnyAsync())
        {
            return;
        }

        // 3. Seed Categories
        var hatsCat = new Category { Name = "Cowboy Hats", Description = "Authentic fur felt, wool, and straw western hats." };
        var bootsCat = new Category { Name = "Western Boots", Description = "Handcrafted full-grain and exotic leather cowboy boots." };
        var jacketsCat = new Category { Name = "Western Jackets & Vests", Description = "Fringe suede, sherpa-lined denim, and ranch outerwear." };
        var shirtsCat = new Category { Name = "Western Shirts", Description = "Pearl-snap flannels and embroidered rodeo button-downs." };
        var denimCat = new Category { Name = "Denim & Chaps", Description = "Heavyweight cowboy-cut jeans and leather riding chaps." };
        var accessoriesCat = new Category { Name = "Leather Belts & Accessories", Description = "Tooled leather belts, silver buckles, and silk wild rags." };

        context.Categories.AddRange(hatsCat, bootsCat, jacketsCat, shirtsCat, denimCat, accessoriesCat);

        // 4. Seed Sizes
        var sizeS = new Size { Name = "S" };
        var sizeM = new Size { Name = "M" };
        var sizeL = new Size { Name = "L" };
        var sizeXL = new Size { Name = "XL" };
        var size40 = new Size { Name = "40" };
        var size41 = new Size { Name = "41" };
        var size42 = new Size { Name = "42" };
        var size43 = new Size { Name = "43" };
        var size44 = new Size { Name = "44" };
        var sizeOne = new Size { Name = "One Size" };

        context.Sizes.AddRange(sizeS, sizeM, sizeL, sizeXL, size40, size41, size42, size43, size44, sizeOne);

        // 5. Seed Colors
        var colorBrown = new Color { Name = "Chestnut Brown", HexCode = "#8B4513" };
        var colorBlack = new Color { Name = "Midnight Black", HexCode = "#1C1C1C" };
        var colorTan = new Color { Name = "Tan Suede", HexCode = "#D2B48C" };
        var colorIndigo = new Color { Name = "Indigo Denim", HexCode = "#2F4F6F" };
        var colorRed = new Color { Name = "Crimson Red", HexCode = "#9B1B30" };
        var colorIvory = new Color { Name = "Ivory Cream", HexCode = "#F5F1E6" };
        var colorCognac = new Color { Name = "Cognac Leather", HexCode = "#9A463D" };

        context.Colors.AddRange(colorBrown, colorBlack, colorTan, colorIndigo, colorRed, colorIvory, colorCognac);

        // 6. Seed Products (12 products across 6 categories)
        var pStetsonHat = new Product
        {
            Name = "Stetson Skyline 6X Cowboy Hat",
            Description = "Classic cattleman crease 6X fur felt hat with satin lining and leather sweatband.",
            BasePrice = 289.99m,
            ImageUrl = "/images/products/stetson-skyline.jpg",
            Category = hatsCat
        };
        var pStrawHat = new Product
        {
            Name = "Resistol Rattler Straw Hat",
            Description = "Breathable vented Mexican palm straw hat built for summer ranch work and rodeos.",
            BasePrice = 149.99m,
            ImageUrl = "/images/products/resistol-rattler.jpg",
            Category = hatsCat
        };
        var pAriatBoots = new Product
        {
            Name = "Ariat Heritage Roper Boots",
            Description = "Full-grain leather roper boots with ATS cushioned footbed and durable Duratread sole.",
            BasePrice = 219.50m,
            ImageUrl = "/images/products/ariat-roper.jpg",
            Category = bootsCat
        };
        var pLuccheseBoots = new Product
        {
            Name = "Lucchese Classic Ostrich Boots",
            Description = "Handmade full-quill ostrich leather western boots with detailed quarter stitching.",
            BasePrice = 459.00m,
            ImageUrl = "/images/products/lucchese-ostrich.jpg",
            Category = bootsCat
        };
        var pFringeJacket = new Product
        {
            Name = "Frontier Suede Fringe Jacket",
            Description = "Supple split-leather suede jacket featuring traditional western yoke and sleeve fringe.",
            BasePrice = 329.00m,
            ImageUrl = "/images/products/frontier-fringe-jacket.jpg",
            Category = jacketsCat
        };
        var pSherpaJacket = new Product
        {
            Name = "Cheyenne Sherpa Denim Jacket",
            Description = "14oz rigid indigo denim trucker jacket lined with heavyweight shearling fleece.",
            BasePrice = 189.99m,
            ImageUrl = "/images/products/cheyenne-sherpa-jacket.jpg",
            Category = jacketsCat
        };
        var pFlannelShirt = new Product
        {
            Name = "Wrangler Pearl Snap Flannel Shirt",
            Description = "Brushed cotton western shirt with authentic pearl snaps and dual sawtooth chest pockets.",
            BasePrice = 79.90m,
            ImageUrl = "/images/products/wrangler-flannel.jpg",
            Category = shirtsCat
        };
        var pRodeoShirt = new Product
        {
            Name = "Rodeo Embroidered Western Shirt",
            Description = "Tailored cotton-blend button-down featuring vintage floral embroidery across the yoke.",
            BasePrice = 94.50m,
            ImageUrl = "/images/products/rodeo-embroidered-shirt.jpg",
            Category = shirtsCat
        };
        var pCowboyJeans = new Product
        {
            Name = "Wrangler Cowboy Cut Raw Jeans",
            Description = "Original fit boot-cut 14.75oz heavyweight cotton denim crafted to fit over western boots.",
            BasePrice = 89.00m,
            ImageUrl = "/images/products/wrangler-jeans.jpg",
            Category = denimCat
        };
        var pLeatherChaps = new Product
        {
            Name = "Outlaw Leather Riding Chaps",
            Description = "Heavy-duty oil-tanned shotgun chaps with brass buckle closures and reinforced thigh guards.",
            BasePrice = 249.00m,
            ImageUrl = "/images/products/outlaw-chaps.jpg",
            Category = denimCat
        };
        var pLeatherBelt = new Product
        {
            Name = "Silver Bull Tooled Leather Belt",
            Description = "Hand-tooled floral harness leather belt paired with a removable antique silver trophy buckle.",
            BasePrice = 64.99m,
            ImageUrl = "/images/products/silver-bull-belt.jpg",
            Category = accessoriesCat
        };
        var pWildRag = new Product
        {
            Name = "Bandana Silk Wild Rag",
            Description = "100% jacquard silk cowboy neckerchief providing wind and sun protection in all seasons.",
            BasePrice = 34.50m,
            ImageUrl = "/images/products/silk-wild-rag.jpg",
            Category = accessoriesCat
        };

        context.Products.AddRange(
            pStetsonHat, pStrawHat, pAriatBoots, pLuccheseBoots,
            pFringeJacket, pSherpaJacket, pFlannelShirt, pRodeoShirt,
            pCowboyJeans, pLeatherChaps, pLeatherBelt, pWildRag);

        // 7. Seed Product Variants (includes normal, low-stock <= 5, and out-of-stock == 0)
        var vStetsonLBrown = new ProductVariant { Product = pStetsonHat, Size = sizeL, Color = colorBrown, StockQuantity = 14, Sku = "WW-HAT-001-L-BRN" };
        var vStetsonMBlack = new ProductVariant { Product = pStetsonHat, Size = sizeM, Color = colorBlack, StockQuantity = 3, Sku = "WW-HAT-001-M-BLK" }; // Low stock
        var vStetsonXLBlack = new ProductVariant { Product = pStetsonHat, Size = sizeXL, Color = colorBlack, StockQuantity = 0, Sku = "WW-HAT-001-XL-BLK" }; // Out of stock

        var vStrawMIvory = new ProductVariant { Product = pStrawHat, Size = sizeM, Color = colorIvory, StockQuantity = 20, Sku = "WW-HAT-002-M-IVR" };
        var vStrawLIvory = new ProductVariant { Product = pStrawHat, Size = sizeL, Color = colorIvory, StockQuantity = 12, Sku = "WW-HAT-002-L-IVR" };

        var vAriat42Brown = new ProductVariant { Product = pAriatBoots, Size = size42, Color = colorBrown, StockQuantity = 18, Sku = "WW-BOT-001-42-BRN" };
        var vAriat43Brown = new ProductVariant { Product = pAriatBoots, Size = size43, Color = colorBrown, StockQuantity = 4, Sku = "WW-BOT-001-43-BRN" }; // Low stock
        var vAriat44Black = new ProductVariant { Product = pAriatBoots, Size = size44, Color = colorBlack, StockQuantity = 9, Sku = "WW-BOT-001-44-BLK" };

        var vLucchese41Cognac = new ProductVariant { Product = pLuccheseBoots, Size = size41, Color = colorCognac, StockQuantity = 2, Sku = "WW-BOT-002-41-COG" }; // Low stock
        var vLucchese42Cognac = new ProductVariant { Product = pLuccheseBoots, Size = size42, Color = colorCognac, StockQuantity = 6, Sku = "WW-BOT-002-42-COG" };

        var vFringeMTan = new ProductVariant { Product = pFringeJacket, Size = sizeM, Color = colorTan, StockQuantity = 8, Sku = "WW-JKT-001-M-TAN" };
        var vFringeLTan = new ProductVariant { Product = pFringeJacket, Size = sizeL, Color = colorTan, StockQuantity = 1, Sku = "WW-JKT-001-L-TAN" }; // Low stock

        var vSherpaMIndigo = new ProductVariant { Product = pSherpaJacket, Size = sizeM, Color = colorIndigo, StockQuantity = 15, Sku = "WW-JKT-002-M-IND" };
        var vSherpaLIndigo = new ProductVariant { Product = pSherpaJacket, Size = sizeL, Color = colorIndigo, StockQuantity = 11, Sku = "WW-JKT-002-L-IND" };
        var vSherpaXLBlack = new ProductVariant { Product = pSherpaJacket, Size = sizeXL, Color = colorBlack, StockQuantity = 0, Sku = "WW-JKT-002-XL-BLK" }; // Out of stock

        var vFlannelMRed = new ProductVariant { Product = pFlannelShirt, Size = sizeM, Color = colorRed, StockQuantity = 25, Sku = "WW-SHR-001-M-RED" };
        var vFlannelLRed = new ProductVariant { Product = pFlannelShirt, Size = sizeL, Color = colorRed, StockQuantity = 19, Sku = "WW-SHR-001-L-RED" };

        var vRodeoSIvory = new ProductVariant { Product = pRodeoShirt, Size = sizeS, Color = colorIvory, StockQuantity = 10, Sku = "WW-SHR-002-S-IVR" };
        var vRodeoMBlack = new ProductVariant { Product = pRodeoShirt, Size = sizeM, Color = colorBlack, StockQuantity = 13, Sku = "WW-SHR-002-M-BLK" };

        var vJeansMIndigo = new ProductVariant { Product = pCowboyJeans, Size = sizeM, Color = colorIndigo, StockQuantity = 30, Sku = "WW-DNM-001-M-IND" };
        var vJeansLIndigo = new ProductVariant { Product = pCowboyJeans, Size = sizeL, Color = colorIndigo, StockQuantity = 22, Sku = "WW-DNM-001-L-IND" };

        var vChapsLBrown = new ProductVariant { Product = pLeatherChaps, Size = sizeL, Color = colorBrown, StockQuantity = 5, Sku = "WW-DNM-002-L-BRN" }; // Low stock
        var vChapsXLBlack = new ProductVariant { Product = pLeatherChaps, Size = sizeXL, Color = colorBlack, StockQuantity = 7, Sku = "WW-DNM-002-XL-BLK" };

        var vBeltOneBrown = new ProductVariant { Product = pLeatherBelt, Size = sizeOne, Color = colorBrown, StockQuantity = 24, Sku = "WW-ACC-001-OS-BRN" };
        var vBeltOneBlack = new ProductVariant { Product = pLeatherBelt, Size = sizeOne, Color = colorBlack, StockQuantity = 16, Sku = "WW-ACC-001-OS-BLK" };

        var vWildRagOneRed = new ProductVariant { Product = pWildRag, Size = sizeOne, Color = colorRed, StockQuantity = 35, Sku = "WW-ACC-002-OS-RED" };

        context.ProductVariants.AddRange(
            vStetsonLBrown, vStetsonMBlack, vStetsonXLBlack,
            vStrawMIvory, vStrawLIvory,
            vAriat42Brown, vAriat43Brown, vAriat44Black,
            vLucchese41Cognac, vLucchese42Cognac,
            vFringeMTan, vFringeLTan,
            vSherpaMIndigo, vSherpaLIndigo, vSherpaXLBlack,
            vFlannelMRed, vFlannelLRed,
            vRodeoSIvory, vRodeoMBlack,
            vJeansMIndigo, vJeansLIndigo,
            vChapsLBrown, vChapsXLBlack,
            vBeltOneBrown, vBeltOneBlack,
            vWildRagOneRed);

        // 8. Seed Promo Codes (active, expired, inactive)
        var promoWest10 = new PromoCode
        {
            Code = "WEST10",
            DiscountPercentage = 10m,
            ExpirationDate = DateTime.UtcNow.AddMonths(6),
            IsActive = true
        };
        var promoCowboy25 = new PromoCode
        {
            Code = "COWBOY25",
            DiscountPercentage = 25m,
            ExpirationDate = DateTime.UtcNow.AddMonths(3),
            IsActive = true
        };
        var promoExpired = new PromoCode
        {
            Code = "EXPIRED20",
            DiscountPercentage = 20m,
            ExpirationDate = DateTime.UtcNow.AddMonths(-1),
            IsActive = true
        };
        var promoInactive = new PromoCode
        {
            Code = "INACTIVE15",
            DiscountPercentage = 15m,
            ExpirationDate = DateTime.UtcNow.AddMonths(6),
            IsActive = false
        };

        context.PromoCodes.AddRange(promoWest10, promoCowboy25, promoExpired, promoInactive);

        // 9. Seed Shipping Addresses
        var addrArthurHome = new Address
        {
            UserId = arthur.Id,
            Street = "bul. Vitosha 45, ap. 12",
            City = "Sofia",
            PostalCode = "1000",
            PhoneNumber = "+359888200001"
        };
        var addrArthurRanch = new Address
        {
            UserId = arthur.Id,
            Street = "ul. Knyaz Boris I 18",
            City = "Plovdiv",
            PostalCode = "4000",
            PhoneNumber = "+359888200001"
        };
        var addrSadie = new Address
        {
            UserId = sadie.Id,
            Street = "bul. Primorski 72",
            City = "Varna",
            PostalCode = "9000",
            PhoneNumber = "+359888200002"
        };
        var addrJohn = new Address
        {
            UserId = john.Id,
            Street = "ul. Aleksandrovska 29",
            City = "Burgas",
            PostalCode = "8000",
            PhoneNumber = "+359888200003"
        };

        context.Addresses.AddRange(addrArthurHome, addrArthurRanch, addrSadie, addrJohn);

        // 10. Seed Favorites
        context.Favorites.AddRange(
            new Favorite { UserId = arthur.Id, Product = pLuccheseBoots },
            new Favorite { UserId = arthur.Id, Product = pFringeJacket },
            new Favorite { UserId = arthur.Id, Product = pStetsonHat },
            new Favorite { UserId = sadie.Id, Product = pSherpaJacket }
        );

        // 11. Seed Active Cart Items for Main Demo Client (Arthur)
        context.CartItems.AddRange(
            new CartItem { UserId = arthur.Id, ProductVariant = vFlannelLRed, Quantity = 2 },
            new CartItem { UserId = arthur.Id, ProductVariant = vWildRagOneRed, Quantity = 1 }
        );

        // 12. Seed Historical & Active Orders (all 5 statuses for workflow & sales reports)
        var order1 = CreateOrder(
            arthur.Id,
            addrArthurHome,
            promoWest10,
            DateTime.UtcNow.AddDays(-25),
            "Delivered",
            (vStetsonLBrown, 1, pStetsonHat.BasePrice),
            (vBeltOneBrown, 1, pLeatherBelt.BasePrice));

        var order2 = CreateOrder(
            arthur.Id,
            addrArthurRanch,
            null,
            DateTime.UtcNow.AddDays(-1),
            "Pending",
            (vAriat42Brown, 1, pAriatBoots.BasePrice),
            (vJeansLIndigo, 2, pCowboyJeans.BasePrice));

        var order3 = CreateOrder(
            sadie.Id,
            addrSadie,
            promoCowboy25,
            DateTime.UtcNow.AddDays(-14),
            "Delivered",
            (vFringeMTan, 1, pFringeJacket.BasePrice),
            (vRodeoSIvory, 2, pRodeoShirt.BasePrice));

        var order4 = CreateOrder(
            sadie.Id,
            addrSadie,
            null,
            DateTime.UtcNow.AddDays(-4),
            "Shipped",
            (vLucchese42Cognac, 1, pLuccheseBoots.BasePrice));

        var order5 = CreateOrder(
            john.Id,
            addrJohn,
            promoWest10,
            DateTime.UtcNow.AddDays(-2),
            "Processing",
            (vSherpaLIndigo, 1, pSherpaJacket.BasePrice),
            (vChapsLBrown, 1, pLeatherChaps.BasePrice));

        var order6 = CreateOrder(
            john.Id,
            addrJohn,
            null,
            DateTime.UtcNow.AddDays(-10),
            "Cancelled",
            (vStrawLIvory, 1, pStrawHat.BasePrice));

        context.Orders.AddRange(order1, order2, order3, order4, order5, order6);

        await context.SaveChangesAsync();
    }

    private static Order CreateOrder(
        string userId,
        Address shippingAddress,
        PromoCode? promoCode,
        DateTime orderDate,
        string status,
        params (ProductVariant Variant, int Quantity, decimal UnitPrice)[] items)
    {
        var order = new Order
        {
            UserId = userId,
            ShippingAddress = shippingAddress,
            PromoCode = promoCode,
            OrderDate = orderDate,
            Status = status
        };

        decimal subtotal = 0m;
        foreach (var (variant, quantity, unitPrice) in items)
        {
            subtotal += unitPrice * quantity;
            order.OrderItems.Add(new OrderItem
            {
                ProductVariant = variant,
                Quantity = quantity,
                UnitPrice = unitPrice
            });
        }

        var discountMultiplier = promoCode is not null
            ? 1m - (promoCode.DiscountPercentage / 100m)
            : 1m;

        order.TotalAmount = Math.Round(subtotal * discountMultiplier, 2, MidpointRounding.AwayFromZero);

        return order;
    }

    private static async Task<ApplicationUser> SeedUserAsync(
        UserManager<ApplicationUser> userManager,
        string email,
        string password,
        string firstName,
        string lastName,
        string phoneNumber,
        string role)
    {
        var existingUser = await userManager.FindByEmailAsync(email);
        if (existingUser is not null)
        {
            return existingUser;
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FirstName = firstName,
            LastName = lastName,
            PhoneNumber = phoneNumber,
            EmailConfirmed = true
        };

        var result = await userManager.CreateAsync(user, password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Failed to seed user '{email}': {errors}");
        }

        await userManager.AddToRoleAsync(user, role);
        return user;
    }
}