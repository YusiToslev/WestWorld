using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Models.Common;
using WestWorld.Core.Models.Products;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;
    private readonly IVariantService _variantService;

    public ProductsController(
        IProductService productService,
        IVariantService variantService)
    {
        _productService = productService;
        _variantService = variantService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResultDto<ProductListItemDto>>> GetProducts(
        [FromQuery] ProductQueryDto query)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var result = await _productService.GetProductsAsync(query, currentUserId);
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ProductDetailDto>> GetProductById(string id)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var product = await _productService.GetProductByIdAsync(id, currentUserId);
        return Ok(product);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPost]
    public async Task<ActionResult<ProductDetailDto>> CreateProduct([FromBody] CreateProductDto dto)
    {
        var created = await _productService.CreateProductAsync(dto);
        return CreatedAtAction(nameof(GetProductById), new { id = created.Id }, created);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPut("{id}")]
    public async Task<ActionResult<ProductDetailDto>> UpdateProduct(
        string id,
        [FromBody] UpdateProductDto dto)
    {
        var updated = await _productService.UpdateProductAsync(id, dto);
        return Ok(updated);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProduct(string id)
    {
        await _productService.DeleteProductAsync(id);
        return NoContent();
    }

    [HttpGet("{productId}/variants")]
    public async Task<ActionResult<IEnumerable<ProductVariantDto>>> GetVariants(string productId)
    {
        var variants = await _variantService.GetByProductIdAsync(productId);
        return Ok(variants);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPost("{productId}/variants")]
    public async Task<ActionResult<ProductVariantDto>> AddVariant(
        string productId,
        [FromBody] CreateVariantDto dto)
    {
        var created = await _variantService.AddAsync(productId, dto);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPut("{productId}/variants/{variantId}")]
    public async Task<ActionResult<ProductVariantDto>> UpdateVariant(
        string productId,
        string variantId,
        [FromBody] UpdateVariantDto dto)
    {
        var updated = await _variantService.UpdateAsync(productId, variantId, dto);
        return Ok(updated);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpDelete("{productId}/variants/{variantId}")]
    public async Task<IActionResult> DeleteVariant(string productId, string variantId)
    {
        await _variantService.DeleteAsync(productId, variantId);
        return NoContent();
    }
}