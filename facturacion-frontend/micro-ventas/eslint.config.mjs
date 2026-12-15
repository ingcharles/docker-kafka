// @ts-check
// Calidad y arquitectura. Las reglas de capas hacen cumplir que las dependencias apunten hacia adentro:
//   presentacion → aplicacion → dominio, e infraestructura implementa los puertos de aplicacion.
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import tseslint from 'typescript-eslint';

const CAPAS_EXTERNAS = ['**/aplicacion/**', '**/infraestructura/**', '**/presentacion/**'];
const ADAPTADORES_HTTP = ['**/infraestructura/**/*-http', '@angular/common/http'];

export default tseslint.config(
  // Copia generada de ui/ (npm run sincronizar-ui): se revisa y se prueba en ui/.
  { ignores: ['src/app/compartido/**'] },
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended, ...tseslint.configs.stylistic, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      'no-console': ['error', { allow: ['error'] }],
      eqeqeq: ['error', 'always'],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['src/app/*/dominio/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: [...CAPAS_EXTERNAS, '@angular/*', 'rxjs'], message: 'El dominio es TypeScript puro: sin Angular ni otras capas.' }] }],
    },
  },
  {
    files: ['src/app/*/aplicacion/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['**/infraestructura/**', '**/presentacion/**', '@angular/common/http'], message: 'La aplicación depende de puertos, no de infraestructura ni de presentación.' }] }],
    },
  },
  {
    files: ['src/app/*/presentacion/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ADAPTADORES_HTTP, message: 'Los componentes no llaman a la API: usan una fachada de aplicación.' }] }],
    },
  },
  {
    // Los types e interfaces van en su propia carpeta (interfaces/ y tipos/ dentro de cada funcionalidad), un archivo por declaración.
    files: ['**/*.ts'],
    ignores: ['**/interfaces/**', '**/tipos/**', '**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration', message: 'Una interface va en la carpeta interfaces/ de su funcionalidad (un archivo por interface).' },
        { selector: 'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration', message: 'Un type va en la carpeta tipos/ de su funcionalidad (un archivo por type).' },
      ],
    },
  },
  {
    files: ['**/*.spec.ts', '**/dobles-en-memoria.ts'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off', '@typescript-eslint/require-await': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: {},
  },
);
