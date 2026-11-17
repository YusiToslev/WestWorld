using System.ComponentModel.DataAnnotations;

namespace WestWorld.Data.Entities;

public class Color
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(7)]
    public string HexCode { get; set; } = string.Empty;
}