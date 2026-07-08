import * as esbuild from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';
import fs from 'fs';

async function build() {
    try {
        console.log('📦 Unificando archivos JS con esbuild...');
        
        // Aseguramos que el directorio de salida existe
        if (!fs.existsSync('public/js')) {
            fs.mkdirSync('public/js', { recursive: true });
        }

        await esbuild.build({
            entryPoints: ['src/js/app.js'],
            bundle: true,
            minify: true,
            sourcemap: false,
            target: ['es2020'],
            outfile: 'public/js/bundle.js',
            write: true,
        });

        console.log('🔒 Ofuscando el bundle generado...');
        const bundlePath = 'public/js/bundle.js';
        const code = fs.readFileSync(bundlePath, 'utf8');
        
        const obfuscationResult = JavaScriptObfuscator.obfuscate(code, {
            compact: true,
            controlFlowFlattening: true,
            controlFlowFlatteningThreshold: 0.75,
            numbersToExpressions: true,
            simplify: true,
            stringArray: true,
            stringArrayEncoding: ['base64'],
            stringArrayThreshold: 0.75,
            splitStrings: true,
            unicodeEscapeSequence: false
        });

        fs.writeFileSync(bundlePath, obfuscationResult.getObfuscatedCode(), 'utf8');
        console.log('✨ Compilación completada con éxito! Bundle guardado y ofuscado en public/js/bundle.js');
    } catch (error) {
        console.error('❌ Error en el proceso de compilación:', error);
        process.exit(1);
    }
}

build();
