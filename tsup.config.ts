import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    unions: 'src/unions.ts',
    boundaries: 'src/boundaries.ts',
    'boundaries-upazilas': 'src/boundaries-upazilas.ts',
    geospatial: 'src/geospatial/index.ts',
    react: 'src/react.ts',
  },
  format: ['cjs', 'esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  splitting: true,
  external: ['react'],
});
