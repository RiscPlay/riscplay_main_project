function log(message) {
    //if (/\b(error|warning):/.test(message)) {
    //     output.textContent += message + "\n";
    //}
}


const { unzipSync } = fflate;


async function  loadScript(src){
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(
            new Error("Erro ao carregar " + src)
        );

        document.head.appendChild(script);
    });
}

async function inspectManifest(){
    const url = new URL(
        "https://riscv-gcc-wasm-compiler-7691f6.gitlab.io/manifest.json");

    const response = await fetchCached(url);

    if (!response.ok) {
        throw new Error("Unable to load manifest.json.");
    }

    const manifest = await response.json();

    console.log("SYSROOT MANIFEST:", manifest);

    return manifest;
}
async function  print_manifest(){
    let manifest=  await inspectManifest();
    console.log("Total:", manifest.sysrootFiles.length);

    console.log(manifest.sysrootFiles.slice(0, 10));

    console.log(
        manifest.sysrootFiles.filter(f =>
            String(f).includes("stdint.h")
        )
    );

    console.log(
        manifest.sysrootFiles.filter(f =>
            String(f).includes("/include/")
        ).slice(0, 20)
    );
    const libs = manifest.sysrootFiles.filter(f =>
        /\/(libc|libgcc|libnosys)\.a$/.test(f)
    );
    console.log(libs);
}



async function  loadSysroot__v2(module){
    const url =
        "https://riscv-gcc-wasm-compiler-7691f6.gitlab.io/sysroot.zip";

    console.log("Downloading sysroot...");

    const response = await fetchCached(url);

    if (!response.ok) {
        throw new Error("Error to download sysroot.zip");
    }

    const zipData = new Uint8Array(
        await response.arrayBuffer()
    );

    console.log(
        `ZIP baixado: ${(zipData.length / 1024 / 1024).toFixed(2)} MB`
    );

    console.log("Descompactando sysroot...");

    const files = unzipSync(zipData);

    let loaded = 0;

    for (const [name, data] of Object.entries(files)) {
        if (name.endsWith("/")) continue;

        const path = name.replace(/^\/+/, "");

        if (path.split("/").includes("..")) {
            throw new Error("Invalid path for ZIP: " + name);
        }

        const targetPath = "/" + path;

        const directory = targetPath.substring(
            0,
            targetPath.lastIndexOf("/")
        );

        module.FS.mkdirTree(directory);

        module.FS.writeFile(targetPath, data);

        loaded++;
    }

    console.log(`Sysroot loaded: ${loaded} arquivos`);

    return loaded;
}



async function  fetchCached(url){
    const cache = await caches.open("riscplay-toolchain-v1");

    let response = await cache.match(url);

    if (response) {
        console.log("Loading cache:", url);
        return response;
    }

    console.log("Downloading from internet:", url);

    response = await fetch(url);

    if (!response.ok) {
        throw new Error("Download error: " + url);
    }

    await cache.put(url, response.clone());

    return response;
}


var sysrootZipFiles = null;

async  function loadSysrootFile__v2(module, file){

    if (sysrootZipFiles === null) {

        const zipUrl ="https://riscv-gcc-wasm-compiler-7691f6.gitlab.io/sysroot.zip"
        

        console.log("Downloading sysroot.zip...");

        const response = await fetchCached(zipUrl);

        if (!response.ok) {
            throw new Error("Error loading sysroot.zip.");
        }

        const zipData = new Uint8Array(
            await response.arrayBuffer()
        );

        console.log("Extracting sysroot...");

        sysrootZipFiles = unzipSync(zipData);
    }

    // Procura o arquivo dentro do ZIP
    const path = file.replace(/^\/+/, "");

    const data = sysrootZipFiles[path];

    if (!data) {
        throw new Error("Arquivo não encontrado no ZIP: " + file);
    }

    const targetPath = "/" + path;

    const directory = targetPath.substring(
        0,
        targetPath.lastIndexOf("/")
    );

    module.FS.mkdirTree(directory);

    module.FS.writeFile(targetPath, data);

    console.log("Biblioteca carregada:", targetPath);
}


async function  loadTool(jsFile,wasmFile, factoryName, logs=null){
    const basePath = new URL(
        "https://riscv-gcc-wasm-compiler-7691f6.gitlab.io/");

    const response = await fetchCached(new URL(jsFile, basePath));

    if (!response.ok) {
        throw new Error(`Erro ao carregar ${jsFile}: HTTP ${response.status}`);
    }

    let source = await response.text();

    // Remove shebang do Node.js
    source = source.replace(/^#!.*(?:\r?\n|$)/, "");

    const factory = new Function(
        source +
        `\nreturn typeof ${factoryName} !== "undefined"
            ? ${factoryName}
            : (typeof createModule !== "undefined"
                ? createModule
                : null);`
    )();

    if (typeof factory !== "function") {
        throw new Error(`Factory ${factoryName} not found.`);
    }

    return await factory({
        noInitialRun: true,
        stdin: () => null,
        print: (text) => {
            //console.log("[stdout]", text);
            log("[stdout] " + text);
        },

        printErr: (text) => {
            const text1 = String(text).trim();

            if (!text1) return;

            const ignored = [
                /^Analyzing compilation unit/,
                /^Time variable\b/,
                /^phase\s+\w+\s*:/,
                /^TOTAL\s*:/,
                /^GGC\b/
            ];

            if (ignored.some(regex => regex.test(text1))) {
                return;
            }
            if(logs!=null){
                logs.push(text);
            }
            console.error("[stderr]", text);
            
            log("[stderr] " + text);
            
        },

        
        locateFile: (path) => {
            return new URL(wasmFile, basePath).href;
        }
    });
}

async function  writeFile(module, path, content){
    module.FS.writeFile(path, content);
}

async function  readFile(module, path){
    return module.FS.readFile(path);
}

async function  deleteFile(module, path){
    if (module.FS.analyzePath(path).exists) {
        module.FS.unlink(path);
    }
}
async function  runTool(module, args, outputFile, name){
    log("Executando: " + name);

    try {
        const result = module.callMain(args);

        log("Return code: " + result);

        if (result !== 0) {
            throw new Error(
                name + " finished with code " + result
            );
        }

        if (outputFile && !module.FS.analyzePath(outputFile).exists) {
            throw new Error(name + " don't created " + outputFile);
        }

    } catch (error) {
        console.error("Erro em " + name, error);
        throw error;
    }
}


async function  binaryToUint32Array(binary){
    const wordCount = Math.ceil(binary.length / 4);

    const result = new Uint32Array(wordCount);
    const view = new DataView(result.buffer);

    for (let i = 0; i < binary.length; i += 4) {
        let word = 0;

        for (let j = 0; j < 4 && i + j < binary.length; j++) {
            word |= binary[i + j] << (j * 8);
        }

        view.setUint32(i, word >>> 0, true);
    }

    return result;
}


export async function loadCompile(logs){

    const cc1 = await loadTool("cc1.js","cc1.wasm", "createCc1",logs);
    const assembler = await loadTool("riscv-as.js","riscv-as.wasm", "createAs");

    const assemblerStartup = await loadTool("riscv-as.js", "riscv-as.wasm", "createAs");
    const linker = await loadTool("riscv-ld.js","riscv-ld.wasm", "createLd");
    const objcopy = await loadTool("riscv-objcopy.js","riscv-objcopy.wasm", "createObjcopy");
    await loadSysroot__v2(cc1);
    let manifest=  await inspectManifest();
    const libraries = manifest.sysrootFiles.filter(f =>
        /\/(libc|libgcc|libnosys)\.a$/.test(f)
    );


    for (const lib of libraries) {
        await loadSysrootFile__v2(linker, lib);
    }
    return {cc1,assembler,assemblerStartup,linker,objcopy,libraries,logs}

}
export async function compileFirmware(sourceFileC,includesDotH,startupS,linkerLD,cc1,assembler,assemblerStartup,linker,objcopy,libraries){
    output.textContent = "";

    try {
        

        for(let i=0;i<includesDotH.length;i++)
            await writeFile(cc1, "/"+includesDotH[i].name, includesDotH[i].src);
        await writeFile(cc1, "/"+sourceFileC.name, sourceFileC.src);


        await runTool(
            cc1,
            [
                "-march=rv32im",
                "-mabi=ilp32",
                "-O0",
                "-ffreestanding",
                "-fno-builtin",
                "-fno-tree-vectorize",
                "-fdata-sections",
                "-ffunction-sections",
                "-fno-asynchronous-unwind-tables",
                "-fno-tree-loop-distribute-patterns",
                "-fno-unwind-tables",
                "-fno-exceptions",
                "-I/",
                "-I/include",
                "-I/usr/local/lib/gcc/riscv32-unknown-elf/15.2.0/include",
                "-o", "/firmware.s",
                "/"+sourceFileC.name
            ],
            "/firmware.s",
            "GCC"
        );

        const assemblyCode = await readFile(cc1, "/firmware.s");

        // ------------------------------------------
        // 2. Assembler
        // ------------------------------------------


        await writeFile(assembler, "/firmware.s", assemblyCode);
        await writeFile(assemblerStartup, "/startup.S", startupS);

        await runTool(
            assembler,
            [
                "-march=rv32im",
                "-mabi=ilp32",
                "-o", "/firmware.o",
                "/firmware.s"
            ],
            "/firmware.o",
            "Assembler "+sourceFileC.name
        );

        await runTool(
            assemblerStartup,
            [
                "-march=rv32im",
                "-mabi=ilp32",
                "-o", "/startup.o",
                "/startup.S"
            ],
            "/startup.o",
            "Assembler startup.S"
        );

        // ------------------------------------------
        // 3. Linker
        // ------------------------------------------


        await writeFile(linker, "/firmware.o", await readFile(assembler, "/firmware.o"));
        await writeFile(linker, "/startup.o", await readFile(assemblerStartup, "/startup.o"));
        await writeFile(linker, "/linker.ld", linkerLD);

        await runTool(
            linker,
            [
                "-m", "elf32lriscv",
                "--gc-sections",
                "-T", "/linker.ld",

                "/startup.o",
                "/firmware.o",

                "--start-group",
                "-L/lib/gcc/riscv32-unknown-elf/15.2.0",
                "-lgcc",
                "--end-group",

                "-o", "/firmware.elf"
            ],
            "/firmware.elf",
            "Linker"
        );

        // ------------------------------------------
        // 4. ELF -> BIN
        // ------------------------------------------

        log("\n4. Gerando firmware.bin...");

        await writeFile(
            objcopy,
            "/firmware.elf",
            await readFile(linker, "/firmware.elf")
        );

        await runTool(
            objcopy,
            [
                "-O", "binary",
                "/firmware.elf",
                "/firmware.bin"
            ],
            "/firmware.bin",
            "Objcopy"
        );

        // ------------------------------------------
        // 5. BIN -> Uint32Array
        // ------------------------------------------


        const binary = await readFile(objcopy, "/firmware.bin");

        const firmware = binaryToUint32Array(binary);
        


        for(let i=0;i<includesDotH.length;i++)
            deleteFile(cc1, "/"+includesDotH[i].name);
        deleteFile(cc1, "/"+sourceFileC.name);
        deleteFile(assembler, "/firmware.s");
        deleteFile(assemblerStartup, "/startup.S");

        deleteFile(linker, "/test.o");
        deleteFile(linker, "/startup.o");
        deleteFile(linker, "/linker.ld");
        deleteFile(objcopy, "/firmware.bin");
        deleteFile(objcopy,"/firmware.elf");
        deleteFile(cc1, "/firmware.s");
        deleteFile(linker, "/firmware.elf");
        deleteFile(linker,"/firmware.o");
        deleteFile(assembler, "/firmware.o");
        deleteFile(assemblerStartup, "/startup.o");
        return firmware;

    } catch (error) {
        log("\nERRO: " + error.message);
        console.error(error);
    }
    ////comp=await loadCompile()
    ///vv = await compileFirmware({'name':'test.c','src':testC1},[{'name':'test.h','src':testH}],startupS,linkerLD,comp.cc1,comp.assembler,comp.assemblerStartup,comp.linker,comp.objcopy,comp.libraries)
}