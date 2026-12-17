using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Addresses;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AddressesController : ControllerBase
{
    private readonly IAddressService _addressService;

    public AddressesController(IAddressService addressService)
    {
        _addressService = addressService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AddressDto>>> GetMyAddresses()
    {
        var userId = GetCurrentUserId();
        var addresses = await _addressService.GetUserAddressesAsync(userId);
        return Ok(addresses);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<AddressDto>> GetAddressById(string id)
    {
        var userId = GetCurrentUserId();
        var address = await _addressService.GetAddressByIdAsync(userId, id);
        return Ok(address);
    }

    [HttpPost]
    public async Task<ActionResult<AddressDto>> CreateAddress([FromBody] CreateAddressDto dto)
    {
        var userId = GetCurrentUserId();
        var created = await _addressService.CreateAddressAsync(userId, dto);
        return CreatedAtAction(nameof(GetAddressById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<AddressDto>> UpdateAddress(
        string id,
        [FromBody] UpdateAddressDto dto)
    {
        var userId = GetCurrentUserId();
        var updated = await _addressService.UpdateAddressAsync(userId, id, dto);
        return Ok(updated);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteAddress(string id)
    {
        var userId = GetCurrentUserId();
        await _addressService.DeleteAddressAsync(userId, id);
        return NoContent();
    }

    private string GetCurrentUserId()
    {
        return User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedException("User is not authenticated.");
    }
}