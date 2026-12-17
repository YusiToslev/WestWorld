using WestWorld.Core.Models.Cart;

namespace WestWorld.Core.Services.Interfaces;

public interface ICartService
{
    Task<CartDto> GetCartAsync(string userId);
    Task<CartDto> AddToCartAsync(string userId, AddToCartDto dto);
    Task<CartDto> UpdateCartItemAsync(string userId, string cartItemId, UpdateCartItemDto dto);
    Task<CartDto> RemoveCartItemAsync(string userId, string cartItemId);
    Task ClearCartAsync(string userId);
}