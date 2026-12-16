using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Users;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data;
using WestWorld.Data.Entities;

namespace WestWorld.Core.Services;

public class UserService : IUserService
{
    private readonly WestWorldDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;

    public UserService(
        WestWorldDbContext context,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        _context = context;
        _userManager = userManager;
        _roleManager = roleManager;
    }

    public async Task<IEnumerable<UserSummaryDto>> GetUsersAsync(string? search, string? role)
    {
        var query =
            from u in _context.Users.AsNoTracking()
            join ur in _context.UserRoles on u.Id equals ur.UserId into userRoles
            from ur in userRoles.DefaultIfEmpty()
            join r in _context.Roles on ur.RoleId equals r.Id into roles
            from r in roles.DefaultIfEmpty()
            select new
            {
                u.Id,
                u.FirstName,
                u.LastName,
                Email = u.Email ?? string.Empty,
                PhoneNumber = u.PhoneNumber ?? string.Empty,
                Role = r.Name ?? "Client",
                u.LockoutEnabled,
                u.LockoutEnd,
                OrderCount = _context.Orders.Count(o => o.UserId == u.Id)
            };

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(u =>
                u.Email.ToLower().Contains(term) ||
                u.FirstName.ToLower().Contains(term) ||
                u.LastName.ToLower().Contains(term) ||
                (u.FirstName + " " + u.LastName).ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            var roleFilter = role.Trim().ToLower();
            query = query.Where(u => u.Role.ToLower() == roleFilter);
        }

        var now = DateTimeOffset.UtcNow;
        var results = await query
            .OrderBy(u => u.Role)
            .ThenBy(u => u.FirstName)
            .ThenBy(u => u.LastName)
            .ToListAsync();

        return results.Select(u => new UserSummaryDto
        {
            Id = u.Id,
            FirstName = u.FirstName,
            LastName = u.LastName,
            Email = u.Email,
            PhoneNumber = u.PhoneNumber,
            Role = u.Role,
            IsLockedOut = u.LockoutEnabled && u.LockoutEnd.HasValue && u.LockoutEnd.Value > now,
            OrderCount = u.OrderCount
        });
    }

    public async Task<UserDetailDto> GetUserByIdAsync(string id)
    {
        var user = await _userManager.FindByIdAsync(id)
            ?? throw new NotFoundException($"User with ID '{id}' was not found.");

        return await BuildUserDetailDtoAsync(user);
    }

    public async Task<UserDetailDto> CreateUserAsync(CreateUserDto dto)
    {
        var targetRole = await _roleManager.FindByNameAsync(dto.Role.Trim())
            ?? throw new BadRequestException($"Role '{dto.Role}' does not exist. Valid roles are: Administrator, Employee, Client.");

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
            PhoneNumber = dto.PhoneNumber.Trim(),
            EmailConfirmed = true
        };

        var createResult = await _userManager.CreateAsync(user, dto.Password);
        if (!createResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to create user.",
                createResult.Errors.Select(e => e.Description));
        }

        var roleResult = await _userManager.AddToRoleAsync(user, targetRole.Name!);
        if (!roleResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to assign role to user.",
                roleResult.Errors.Select(e => e.Description));
        }

        return await BuildUserDetailDtoAsync(user);
    }

    public async Task<UserDetailDto> UpdateUserAsync(string id, UpdateUserDto dto)
    {
        var user = await _userManager.FindByIdAsync(id)
            ?? throw new NotFoundException($"User with ID '{id}' was not found.");

        var newEmail = dto.Email.Trim();
        if (!string.Equals(user.Email, newEmail, StringComparison.OrdinalIgnoreCase))
        {
            var existingWithEmail = await _userManager.FindByEmailAsync(newEmail);
            if (existingWithEmail is not null && existingWithEmail.Id != user.Id)
            {
                throw new ConflictException("Another account with this email already exists.");
            }

            user.Email = newEmail;
            user.UserName = newEmail;
        }

        user.FirstName = dto.FirstName.Trim();
        user.LastName = dto.LastName.Trim();
        user.PhoneNumber = dto.PhoneNumber.Trim();

        var updateResult = await _userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to update user.",
                updateResult.Errors.Select(e => e.Description));
        }

        return await BuildUserDetailDtoAsync(user);
    }

    public async Task<UserDetailDto> ChangeUserRoleAsync(string id, ChangeRoleDto dto, string currentAdminId)
    {
        if (id == currentAdminId)
        {
            throw new BadRequestException("You cannot change your own role.");
        }

        var user = await _userManager.FindByIdAsync(id)
            ?? throw new NotFoundException($"User with ID '{id}' was not found.");

        var targetRole = await _roleManager.FindByNameAsync(dto.Role.Trim())
            ?? throw new BadRequestException($"Role '{dto.Role}' does not exist. Valid roles are: Administrator, Employee, Client.");

        var currentRoles = await _userManager.GetRolesAsync(user);
        if (currentRoles.Count > 0)
        {
            var removeResult = await _userManager.RemoveFromRolesAsync(user, currentRoles);
            if (!removeResult.Succeeded)
            {
                throw new BadRequestException(
                    "Failed to remove existing user roles.",
                    removeResult.Errors.Select(e => e.Description));
            }
        }

        var addResult = await _userManager.AddToRoleAsync(user, targetRole.Name!);
        if (!addResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to assign new role.",
                addResult.Errors.Select(e => e.Description));
        }

        await _userManager.UpdateSecurityStampAsync(user);

        return await BuildUserDetailDtoAsync(user);
    }

    public async Task<UserDetailDto> LockUserAsync(string id, string currentAdminId)
    {
        if (id == currentAdminId)
        {
            throw new BadRequestException("You cannot lock your own account.");
        }

        var user = await _userManager.FindByIdAsync(id)
            ?? throw new NotFoundException($"User with ID '{id}' was not found.");

        if (!user.LockoutEnabled)
        {
            await _userManager.SetLockoutEnabledAsync(user, true);
        }

        var lockResult = await _userManager.SetLockoutEndDateAsync(user, DateTimeOffset.MaxValue);
        if (!lockResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to lock user account.",
                lockResult.Errors.Select(e => e.Description));
        }

        await _userManager.UpdateSecurityStampAsync(user);

        return await BuildUserDetailDtoAsync(user);
    }

    public async Task<UserDetailDto> UnlockUserAsync(string id)
    {
        var user = await _userManager.FindByIdAsync(id)
            ?? throw new NotFoundException($"User with ID '{id}' was not found.");

        var unlockResult = await _userManager.SetLockoutEndDateAsync(user, null);
        if (!unlockResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to unlock user account.",
                unlockResult.Errors.Select(e => e.Description));
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        return await BuildUserDetailDtoAsync(user);
    }

    public async Task DeleteUserAsync(string id, string currentAdminId)
    {
        if (id == currentAdminId)
        {
            throw new BadRequestException("You cannot delete your own account.");
        }

        var user = await _userManager.FindByIdAsync(id)
            ?? throw new NotFoundException($"User with ID '{id}' was not found.");

        var hasOrders = await _context.Orders.AnyAsync(o => o.UserId == id);
        if (hasOrders)
        {
            throw new ConflictException(
                "Cannot delete a user with existing order history. Lock the account instead to preserve financial records.");
        }

        var deleteResult = await _userManager.DeleteAsync(user);
        if (!deleteResult.Succeeded)
        {
            throw new BadRequestException(
                "Failed to delete user.",
                deleteResult.Errors.Select(e => e.Description));
        }
    }

    private async Task<UserDetailDto> BuildUserDetailDtoAsync(ApplicationUser user)
    {
        var role = (await _userManager.GetRolesAsync(user)).FirstOrDefault() ?? "Client";
        var orderCount = await _context.Orders.CountAsync(o => o.UserId == user.Id);
        var addressCount = await _context.Addresses.CountAsync(a => a.UserId == user.Id);
        var favoriteCount = await _context.Favorites.CountAsync(f => f.UserId == user.Id);

        var isLockedOut = user.LockoutEnabled
            && user.LockoutEnd.HasValue
            && user.LockoutEnd.Value > DateTimeOffset.UtcNow;

        return new UserDetailDto
        {
            Id = user.Id,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email ?? string.Empty,
            PhoneNumber = user.PhoneNumber ?? string.Empty,
            Role = role,
            IsLockedOut = isLockedOut,
            LockoutEnd = isLockedOut ? user.LockoutEnd : null,
            OrderCount = orderCount,
            AddressCount = addressCount,
            FavoriteCount = favoriteCount
        };
    }
}