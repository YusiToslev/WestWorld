using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Auth;

public class UpdateProfileDto
{
    [Required]
    [MaxLength(250)]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [MaxLength(250)]
    public string LastName { get; set; } = string.Empty;

    [Required]
    [Phone]
    [MaxLength(20)]
    public string PhoneNumber { get; set; } = string.Empty;
}