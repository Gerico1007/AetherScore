import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La page est servie à https://gmusicassembly.com/partitions/, avec catalogue.json et capsules/ posés à côté d'elle.
// publicDir est coupé : Vite recopierait tout public/ dans la page, alors que rien ne devient public sans décision.
export default defineConfig({
  base: '/partitions/',
  publicDir: false,
  server: { port: 3000 },
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
});
