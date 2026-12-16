using WestWorld.Core.Models.Users;

namespace WestWorld.Core.Services.Interfaces;

public interface IUserService
{
    Task<IEnumerable<UserSummaryDto>> GetUsersAsync(string? search, string? role);
    Task<UserDetailDto> GetUserByIdAsync(string id);
    Task<UserDetailDto> CreateUserAsync(CreateUserDto dto);
    Task<UserDetailDto> UpdateUserAsync(string id, UpdateUserDto dto);
    Task<UserDetailDto> ChangeUserRoleAsync(string id, ChangeRoleDto dto, string currentAdminId);
    Task<UserDetailDto> LockUserAsync(string id, string currentAdminId);
    Task<UserDetailDto> UnlockUserAsync(string id);
    Task DeleteUserAsync(string id, string currentAdminId);
}