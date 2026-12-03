export default {
  outputDir: '_site/assets',
  javascript: { entryPoints: { app: 'js/app.js', admin: 'js/admin.js', 'uswds-init': 'js/uswds-init.js' } },
  sass: { entryPoint: 'styles/styles.scss' },
  watch: ['styles', 'js', 'src/styles', 'public/admin'],
};
