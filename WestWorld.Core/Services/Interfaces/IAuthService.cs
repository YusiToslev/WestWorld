using WestWorld.Core.Models.Auth;

namespace WestWorld.Core.Services.Interfaces;

public interface IAuthService
{
    Task<UserProfileDto> RegisterAsync(RegisterDto dto);
    Task<UserProfileDto> LoginAsync(LoginDto dto);
    Task LogoutAsync();
    Task<UserProfileDto> GetCurrentUserAsync(string userId);
    Task<UserProfileDto> UpdateProfileAsync(string userId, UpdateProfileDto dto);
    Task ChangePasswordAsync(string userId, ChangePasswordDto dto);
}