using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Favorites;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class FavoriteService : IFavoriteService
{
    private readonly IRepository<Favorite> _favoriteRepo;
    private readonly IRepository<Product> _productRepo;

    public FavoriteService(
        IRepository<Favorite> favoriteRepo,
        IRepository<Product> productRepo)
    {
        _favoriteRepo = favoriteRepo;
        _productRepo = productRepo;
    }

    public async Task<IEnumerable<FavoriteItemDto>> GetUserFavoritesAsync(string userId)
    {
        var favorites = await _favoriteRepo.AllReadOnly()
            .Include(f => f.Product)
                .ThenInclude(p => p.Category)
            .Include(f => f.Product)
                .ThenInclude(p => p.Variants)
            .AsSplitQuery()
            .Where(f => f.UserId == userId)
            .OrderBy(f => f.Product.Name)
            .ToListAsync();

        return favorites.Select(f => MapToDto(f.Id, f.Product));
    }

    public async Task<FavoriteItemDto> AddFavoriteAsync(string userId, string productId)
    {
        var product = await _productRepo.AllReadOnly()
            .Include(p => p.Category)
            .Include(p => p.Variants)
            .AsSplitQuery()
            .FirstOrDefaultAsync(p => p.Id == productId)
            ?? throw new NotFoundException($"Product with ID '{productId}' was not found.");

        var alreadyExists = await _favoriteRepo.AllReadOnly()
            .AnyAsync(f => f.UserId == userId && f.ProductId == productId);

        if (alreadyExists)
        {
            throw new ConflictException("This product is already in your favorites.");
        }

        var favorite = new Favorite
        {
            UserId = userId,
            ProductId = productId
        };

        await _favoriteRepo.AddAsync(favorite);
        await _favoriteRepo.SaveChangesAsync();

        return MapToDto(favorite.Id, product);
    }

    public async Task RemoveFavoriteAsync(string userId, string productId)
    {
        var favorite = await _favoriteRepo.All()
            .FirstOrDefaultAsync(f => f.UserId == userId && f.ProductId == productId)
            ?? throw new NotFoundException("This product is not in your favorites.");

        _favoriteRepo.Delete(favorite);
        await _favoriteRepo.SaveChangesAsync();
    }

    private static FavoriteItemDto MapToDto(string favoriteId, Product product) => new()
    {
        Id = favoriteId,
        ProductId = product.Id,
        ProductName = product.Name,
        BasePrice = product.BasePrice,
        ImageUrl = product.ImageUrl,
        CategoryName = product.Category.Name,
        TotalStock = product.Variants.Sum(v => v.StockQuantity)
    };
}