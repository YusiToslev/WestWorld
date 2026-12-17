using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Favorites;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FavoritesController : ControllerBase
{
    private readonly IFavoriteService _favoriteService;

    public FavoritesController(IFavoriteService favoriteService)
    {
        _favoriteService = favoriteService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<FavoriteItemDto>>> GetMyFavorites()
    {
        var userId = GetCurrentUserId();
        var favorites = await _favoriteService.GetUserFavoritesAsync(userId);
        return Ok(favorites);
    }

    [HttpPost("{productId}")]
    public async Task<ActionResult<FavoriteItemDto>> AddFavorite(string productId)
    {
        var userId = GetCurrentUserId();
        var added = await _favoriteService.AddFavoriteAsync(userId, productId);
        return StatusCode(StatusCodes.Status201Created, added);
    }

    [HttpDelete("{productId}")]
    public async Task<IActionResult> RemoveFavorite(string productId)
    {
        var userId = GetCurrentUserId();
        await _favoriteService.RemoveFavoriteAsync(userId, productId);
        return NoContent();
    }

    private string GetCurrentUserId()
    {
        return User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedException("User is not authenticated.");
    }
}