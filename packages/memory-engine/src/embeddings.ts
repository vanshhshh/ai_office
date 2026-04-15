export function embedText(text: string, dimensions = 16): number[] {
  const safeDimensions = Math.max(4, dimensions);
  const vector = Array.from({ length: safeDimensions }, () => 0);

  for (let index = 0; index < text.length; index += 1) {
    const position = index % safeDimensions;
    vector[position] += text.charCodeAt(index) / 255;
  }

  return vector;
}