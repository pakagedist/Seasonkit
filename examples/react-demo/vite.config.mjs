import {defineConfig, loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import seasonkit from '@seasonkit/vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), seasonkit({dir: 'seasons', env})]
  };
});