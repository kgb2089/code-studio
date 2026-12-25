import manifest from './public/engines/manifest.json';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  define: { __ENGINE_MANIFEST__: JSON.stringify(manifest) },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'strip-crossorigin-same-origin',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html.replace(/ crossorigin/g, '');
        },
      },
    },
  ],
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    exclude: ['@yowasp/clang', 'pyodide'],
  },
  build: {
    target: ['es2019', 'safari14'],
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          project: ['./src/storage/projectPaths.ts', './src/storage/backup.ts', './src/engines/projectFiles.ts'],
          diagnostics: ['./src/components/DiagnosticGuide.tsx'],
          memory: ['./src/components/MemoryLab.tsx', './src/components/MemoryView.tsx', './src/components/memorySteps.ts'],
          learning: [
            './src/components/LearningPlayback.tsx', './src/components/LearningProgressBar.tsx',
            './src/components/ReviewNotebook.tsx', './src/learning/review.ts',
            './src/components/ProblemBank.tsx', './src/learning/problemBank.ts',
            './src/components/DailyStudy.tsx', './src/learning/daily.ts',
            './src/components/ReviewPlan.tsx', './src/learning/reviewPlan.ts',
            './src/learning/progress.ts', './src/components/LearningDashboard.tsx',
            './src/components/GraphComparisonLab.tsx',
            './src/components/SortComparisonLab.tsx',
            './src/learning/index.ts', './src/components/RecursionPrediction.tsx', './src/components/FibComparisonLab.tsx',
            './src/components/KnapsackLab.tsx', './src/components/KnapsackSpaceLab.tsx',
          ],
          syntax: ['@lezer/common', '@lezer/lr', '@lezer/highlight', '@lezer/python', '@lezer/cpp'],
          codemirror: [
            'codemirror',
            '@codemirror/state',
            '@codemirror/view',
            '@codemirror/language',
            '@codemirror/commands',
            '@codemirror/autocomplete',
            '@codemirror/search',
            '@codemirror/lint',
            '@codemirror/lang-python',
            '@codemirror/lang-cpp',
            '@codemirror/theme-one-dark',
          ],
          vendor: ['react', 'react-dom', 'lucide-react', 'idb', 'jszip'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    cors: true,
  },
  preview: {
    host: true,
    port: 4173,
    cors: true,
  },
});
