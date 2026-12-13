using Microsoft.AspNetCore.Identity;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Auth;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;

namespace WestWorld.Core.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager)
    {
        _userManager = userManager;
        _signInManager = signInManager;
    }

    public async Task<UserProfileDto> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim();
        var existingUser = await _userManager.FindByEmailAsync(email);
        if (existingUser is not null)
        {
            throw new ConflictException("An account with this email already exists.");
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            PhoneNumber = dto.PhoneNumber.Trim()
        };

        var createResult = await _userManager.CreateAsync(user, dto.Password);
        if (!createResult.Succeeded)
        {
            throw new BadRequestException(
                "Registration failed.",
                createResult.Errors.Select(e => e.Description));
        }

        var roleResult = await _userManager.AddToRoleAsync(user, "Client");
        if (!roleResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to assign default role.",
                roleResult.Errors.Select(e => e.Description));
        }

        await _signInManager.SignInAsync(user, isPersistent: false);

        return MapToProfileDto(user, "Client");
    }

    public async Task<UserProfileDto> LoginAsync(LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email.Trim());
        if (user is null)
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        var signInResult = await _signInManager.PasswordSignInAsync(
            user,
            dto.Password,
            isPersistent: true,
            lockoutOnFailure: true);

        if (signInResult.IsLockedOut)
        {
            throw new ForbiddenException("This account is locked. Please contact an administrator.");
        }

        if (!signInResult.Succeeded)
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        var role = (await _userManager.GetRolesAsync(user)).FirstOrDefault() ?? "Client";
        return MapToProfileDto(user, role);
    }

    public async Task LogoutAsync()
    {
        await _signInManager.SignOutAsync();
    }

    public async Task<UserProfileDto> GetCurrentUserAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        var role = (await _userManager.GetRolesAsync(user)).FirstOrDefault() ?? "Client";
        return MapToProfileDto(user, role);
    }

    public async Task<UserProfileDto> UpdateProfileAsync(string userId, UpdateProfileDto dto)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        user.FirstName = dto.FirstName.Trim();
        user.LastName = dto.LastName.Trim();
        user.PhoneNumber = dto.PhoneNumber.Trim();

        var updateResult = await _userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to update profile.",
                updateResult.Errors.Select(e => e.Description));
        }

        var role = (await _userManager.GetRolesAsync(user)).FirstOrDefault() ?? "Client";
        return MapToProfileDto(user, role);
    }

    public async Task ChangePasswordAsync(string userId, ChangePasswordDto dto)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        var changeResult = await _userManager.ChangePasswordAsync(
            user,
            dto.CurrentPassword,
            dto.NewPassword);

        if (!changeResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to change password.",
                changeResult.Errors.Select(e => e.Description));
        }

        // Refresh the cookie so the current session stays valid after the security stamp changes
        await _signInManager.RefreshSignInAsync(user);
    }

    private static UserProfileDto MapToProfileDto(ApplicationUser user, string role) => new()
    {
        Id = user.Id,
        FirstName = user.FirstName,
        LastName = user.LastName,
        Email = user.Email ?? string.Empty,
        PhoneNumber = user.PhoneNumber ?? string.Empty,
        Role = role
    };
}