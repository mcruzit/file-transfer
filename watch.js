import * as esbuild from 'esbuild';

async function watch() {
    try {
        console.log('👀 Vigilando cambios en src/ para compilar el frontend...');
        const ctx = await esbuild.context({
            entryPoints: ['src/js/app.js'],
            bundle: true,
            minify: false, // No minificar en desarrollo para depurar más rápido
            sourcemap: true, // Habilitar mapas de código
            target: ['es2020'],
            outfile: 'public/js/bundle.js',
        });
        
        await ctx.watch();
    } catch (error) {
        console.error('❌ Error en el vigilante de compilación:', error);
        process.exit(1);
    }
}

watch();
