using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Users;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator")]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserSummaryDto>>> GetUsers(
        [FromQuery] string? search,
        [FromQuery] string? role)
    {
        var users = await _userService.GetUsersAsync(search, role);
        return Ok(users);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<UserDetailDto>> GetUserById(string id)
    {
        var user = await _userService.GetUserByIdAsync(id);
        return Ok(user);
    }

    [HttpPost]
    public async Task<ActionResult<UserDetailDto>> CreateUser([FromBody] CreateUserDto dto)
    {
        var createdUser = await _userService.CreateUserAsync(dto);
        return CreatedAtAction(nameof(GetUserById), new { id = createdUser.Id }, createdUser);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<UserDetailDto>> UpdateUser(string id, [FromBody] UpdateUserDto dto)
    {
        var updatedUser = await _userService.UpdateUserAsync(id, dto);
        return Ok(updatedUser);
    }

    [HttpPut("{id}/role")]
    public async Task<ActionResult<UserDetailDto>> ChangeUserRole(string id, [FromBody] ChangeRoleDto dto)
    {
        var currentAdminId = GetCurrentUserId();
        var updatedUser = await _userService.ChangeUserRoleAsync(id, dto, currentAdminId);
        return Ok(updatedUser);
    }

    [HttpPut("{id}/lock")]
    public async Task<ActionResult<UserDetailDto>> LockUser(string id)
    {
        var currentAdminId = GetCurrentUserId();
        var lockedUser = await _userService.LockUserAsync(id, currentAdminId);
        return Ok(lockedUser);
    }

    [HttpPut("{id}/unlock")]
    public async Task<ActionResult<UserDetailDto>> UnlockUser(string id)
    {
        var unlockedUser = await _userService.UnlockUserAsync(id);
        return Ok(unlockedUser);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        var currentAdminId = GetCurrentUserId();
        await _userService.DeleteUserAsync(id, currentAdminId);
        return NoContent();
    }

    private string GetCurrentUserId()
    {
        return User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedException("User is not authenticated.");
    }
}