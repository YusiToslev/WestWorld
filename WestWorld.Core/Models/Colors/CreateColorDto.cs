using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Colors;

public class CreateColorDto
{
    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^#[0-9A-Fa-f]{6}$", ErrorMessage = "HexCode must be a valid 6-digit hex color (e.g., #8B4513).")]
    public string HexCode { get; set; } = string.Empty;
}