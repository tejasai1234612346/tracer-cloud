describe('Simple test', () => {
  it('should work', () => {
    expect(true).toBe(true)
  })

  it('should have jest-dom matchers', () => {
    const element = document.createElement('div')
    element.textContent = 'test'
    document.body.appendChild(element)
    
    expect(element).toBeInTheDocument()
    document.body.removeChild(element)
  })
}) 