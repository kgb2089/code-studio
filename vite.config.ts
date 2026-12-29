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
    // 모듈이 아닌 워커의 이름들이 사용자 코드의 전역과 섞이지 않게 함수로 감싼다.
    plugins: () => [{
      name: 'wrap-classic-worker',
      // 압축기가 덧붙이는 도우미까지 감싸도록 마지막에 한다.
      generateBundle(_, bundle) {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== 'chunk' || chunk.name !== 'javascript.worker') continue;
          if (chunk.imports.length || chunk.dynamicImports.length || chunk.exports.length) throw new Error('JavaScript 워커는 한 파일이어야 합니다.');
          chunk.code = `(()=>{${chunk.code}\n})();\n`;
        }
      },
    }],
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
          diagnostics: ['./src/components/DiagnosticGuide.tsx', './src/grading/compare.ts', './src/grading/normalize.ts'],
          memory: ['./src/components/MemoryLab.tsx', './src/components/MemoryView.tsx', './src/components/memorySteps.ts',
            './src/components/WatchPanel.tsx', './src/components/variableWatch.ts',
            './src/components/BreakpointBar.tsx', './src/engines/breakCondition.ts',
            './src/components/RecordPanel.tsx', './src/components/recordSearch.ts', './src/components/StepRows.tsx',
            './src/components/VersusPanel.tsx', './src/components/runDiff.ts'],
          problems: ['./src/learning/problemBank.ts', './src/learning/problemSolve.ts', './src/learning/hiddenCases.ts', './src/learning/modelAnswers.ts',
            './src/learning/problemInputs.ts', './src/learning/problemHints.ts', './src/learning/own/records.ts', './src/learning/topicProblems/index.ts'],
          topics: ['./src/learning/index.ts', './src/learning/progress.ts', './src/learning/daily.ts', './src/learning/review.ts'],
          panels: ['./src/components/Sidebar.tsx', './src/components/SettingsModal.tsx', './src/components/RestoreDialog.tsx', './src/components/SavePanel.tsx'],
          learning: [
            './src/components/LearningPlayback.tsx', './src/components/LearningProgressBar.tsx',
            './src/components/ReviewNotebook.tsx',
            './src/components/ProblemBank.tsx',
            './src/components/ProblemSolve.tsx',
            './src/components/BottomPanel.tsx', './src/components/AnswerCompare.tsx', './src/grading/useAnswerCompare.ts',
            './src/components/ProblemHints.tsx',
            './src/components/SolutionSamples.tsx', './src/grading/useSampleGrading.ts',
            './src/components/DailyStudy.tsx',
            './src/components/ReviewPlan.tsx', './src/learning/reviewPlan.ts',
            './src/components/LearningDashboard.tsx',
            './src/components/GraphComparisonLab.tsx', './src/components/DeepLabPanel.tsx', './src/components/GrammarPanel.tsx', './src/components/LabFigure.tsx', './src/learning/labs/index.ts',
            './src/components/SortComparisonLab.tsx',
            './src/components/RecursionPrediction.tsx', './src/components/FibComparisonLab.tsx',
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
          vendor: ['react', 'react-dom', 'react-dom/client', 'scheduler', 'lucide-react', 'idb', 'jszip'],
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
