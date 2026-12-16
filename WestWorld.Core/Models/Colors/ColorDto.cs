namespace WestWorld.Core.Models.Colors;

public class ColorDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string HexCode { get; set; } = string.Empty;
    public int VariantCount { get; set; }
}