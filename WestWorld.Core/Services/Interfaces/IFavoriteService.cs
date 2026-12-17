using WestWorld.Core.Models.Favorites;

namespace WestWorld.Core.Services.Interfaces;

public interface IFavoriteService
{
    Task<IEnumerable<FavoriteItemDto>> GetUserFavoritesAsync(string userId);
    Task<FavoriteItemDto> AddFavoriteAsync(string userId, string productId);
    Task RemoveFavoriteAsync(string userId, string productId);
}