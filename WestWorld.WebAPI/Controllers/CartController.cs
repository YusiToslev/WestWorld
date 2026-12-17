using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Cart;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CartController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<ActionResult<CartDto>> GetCart()
    {
        var userId = GetCurrentUserId();
        var cart = await _cartService.GetCartAsync(userId);
        return Ok(cart);
    }

    [HttpPost("items")]
    public async Task<ActionResult<CartDto>> AddToCart([FromBody] AddToCartDto dto)
    {
        var userId = GetCurrentUserId();
        var updatedCart = await _cartService.AddToCartAsync(userId, dto);
        return Ok(updatedCart);
    }

    [HttpPut("items/{cartItemId}")]
    public async Task<ActionResult<CartDto>> UpdateCartItem(
        string cartItemId,
        [FromBody] UpdateCartItemDto dto)
    {
        var userId = GetCurrentUserId();
        var updatedCart = await _cartService.UpdateCartItemAsync(userId, cartItemId, dto);
        return Ok(updatedCart);
    }

    [HttpDelete("items/{cartItemId}")]
    public async Task<ActionResult<CartDto>> RemoveCartItem(string cartItemId)
    {
        var userId = GetCurrentUserId();
        var updatedCart = await _cartService.RemoveCartItemAsync(userId, cartItemId);
        return Ok(updatedCart);
    }

    [HttpDelete]
    public async Task<IActionResult> ClearCart()
    {
        var userId = GetCurrentUserId();
        await _cartService.ClearCartAsync(userId);
        return NoContent();
    }

    private string GetCurrentUserId()
    {
        return User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedException("User is not authenticated.");
    }
}