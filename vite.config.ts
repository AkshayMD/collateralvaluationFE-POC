import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  return {
    plugins: [
      react({
        // Include TSX too; project uses React components throughout `src/`.
        include: '**/*.{jsx,js,tsx,ts}',
      }),
      tailwindcss(),
    ],

    esbuild: {
      // Treat both JSX and TSX as JSX-capable sources.
      loader: 'tsx',
      include: /src\/.*\.[jt]sx?$/,
      exclude: [],
    },

    optimizeDeps: {
      esbuildOptions: {
        loader: {
          '.js': 'jsx',
          '.jsx': 'jsx',
          '.tsx': 'tsx',
          '.ts': 'ts',
        },
      },
    },

    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://localhost:5001',
          changeOrigin: true,
        }
      },
    },

    build: {
      outDir: 'build',
      sourcemap: true,
    },
  }
})
