import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const repo = 'https://github.com/kritnambutt/3D-engine';
const group = (label, th, items) => ({ label, translations: { th }, items });

export default defineConfig({
  site: 'https://3d-engine.yoplayground.com',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: '3D Engine',
      description: 'Ready-made cars, trees, buildings, surfaces and lighting for Three.js maps and games.',
      locales: { root: { label: 'English', lang: 'en' }, th: { label: 'ไทย', lang: 'th' } },
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/site/` },
      customCss: ['@fontsource-variable/anuphan', '@fontsource/bai-jamjuree/600.css', '@fontsource/bai-jamjuree/700.css', './src/styles.css'],
      logo: { src: './src/assets/logo.svg', alt: '' },
      components: { Hero: './src/components/Hero.astro' },
      expressiveCode: { styleOverrides: { borderRadius: '0.375rem', borderColor: 'transparent', codePaddingBlock: '1rem' } },
      sidebar: [
        group('Start here', 'เริ่มต้น', ['index', 'library', 'drive', 'start/install', 'start/first-scene']),
        group('Parts', 'ชิ้นส่วน', ['assets', 'vehicles', 'scenes', 'car-parts', 'characters', 'sculpting', 'trees', 'buildings', 'props', 'rooms', 'railway', 'nature', 'surfaces']),
        group('Picture', 'ภาพ', ['styles', 'ink']),
        group('Reference', 'ข้อมูลอ้างอิง', ['commands', 'car-detail', 'accuracy', 'credits']),
        group('Project', 'โปรเจกต์', ['support']),
      ],
    }),
  ],
});
