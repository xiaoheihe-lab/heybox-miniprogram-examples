import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

// 单元测试直接挂载 Vue 组件，无需生成宿主清单。
export default defineConfig({ plugins: [vue({ template: { compilerOptions: { isCustomElement: tag => tag === 'hb-post' } } })] });
