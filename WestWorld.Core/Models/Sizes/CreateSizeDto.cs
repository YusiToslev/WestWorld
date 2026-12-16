using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Sizes;

public class CreateSizeDto
{
    [Required]
    [MaxLength(20)]
    public string Name { get; set; } = string.Empty;
}