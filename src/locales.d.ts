// TypeScript declaration for JSON imports (used by i18n locales)
declare module "*.json" {
  const value: Record<string, unknown>;
  export default value;
}
