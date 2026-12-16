using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Users;

public class CreateUserDto
{
    [Required]
    [MaxLength(250)]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [MaxLength(250)]
    public string LastName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [Phone]
    [MaxLength(20)]
    public string PhoneNumber { get; set; } = string.Empty;

    [Required]
    [MinLength(6, ErrorMessage = "Password must be at least 6 characters long.")]
    [MaxLength(200)]
    public string Password { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string Role { get; set; } = "Client";
}