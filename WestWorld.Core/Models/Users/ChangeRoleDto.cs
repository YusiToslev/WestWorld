using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Users;

public class ChangeRoleDto
{
    [Required]
    [MaxLength(30)]
    public string Role { get; set; } = string.Empty;
}