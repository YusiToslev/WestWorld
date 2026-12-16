using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Models.Sizes;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SizesController : ControllerBase
{
    private readonly ISizeService _sizeService;

    public SizesController(ISizeService sizeService)
    {
        _sizeService = sizeService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<SizeDto>>> GetAll()
    {
        var sizes = await _sizeService.GetAllAsync();
        return Ok(sizes);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<SizeDto>> GetById(string id)
    {
        var size = await _sizeService.GetByIdAsync(id);
        return Ok(size);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPost]
    public async Task<ActionResult<SizeDto>> Create([FromBody] CreateSizeDto dto)
    {
        var created = await _sizeService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPut("{id}")]
    public async Task<ActionResult<SizeDto>> Update(string id, [FromBody] UpdateSizeDto dto)
    {
        var updated = await _sizeService.UpdateAsync(id, dto);
        return Ok(updated);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        await _sizeService.DeleteAsync(id);
        return NoContent();
    }
}