
function comp___ide(options){


    let uuidv4 = () => {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);

      // UUID version 4
      bytes[6] = (bytes[6] & 0x0f) | 0x40;

      // UUID variant
      bytes[8] = (bytes[8] & 0x3f) | 0x80;

      return [...bytes]
        .map((b, i) => {
          const hex = b.toString(16).padStart(2, '0');
          return [4, 6, 8, 10].includes(i) ? '-' + hex : hex;
        })
        .join('');
    }

    let element =  {"id":uuidv4(),'filename':"untitled" + 0, 'content':''};
    let gcc_module=null;
    let validate_tabs= (tabs)=>{
        let files_with_the_same_name=[];
        let c_files=[];         
        let ld_files=[];
        let s_files=[];
        let filenames_without_extension=[];
        let files_with_invalid_extension=[]

        let error_detected=false;
        let file_names=[];

        for(let i=0;i<tabs.length;i++){
            for(let j=0;j<file_names.length;j++){
                if(tabs[i].filename==file_names[j]){
                    let file_exists_in___files_with_the_same_name=false;
                    for(let k=0;k<files_with_the_same_name.length;k++){
                        if(files_with_the_same_name[k]==file_names[j]){
                            file_exists_in___files_with_the_same_name=true;
                            break;
                        }
                    }
                    if(file_exists_in___files_with_the_same_name==false){
                        files_with_the_same_name.push(file_names[j])
                    }
                }
            }
            file_names.push(tabs[i].filename);

            let filename_fields=tabs[i].filename.split(".");
            if(filename_fields.length==1)
                filenames_without_extension.push(tabs[i].filename);
            if(filename_fields[1]=='c')
                c_files.push(tabs[i].filename);
            else if(filename_fields[1]=='S')
                s_files.push(tabs[i].filename)
            else if(filename_fields[1]=='ld')
                ld_files.push(tabs[i].filename);
            else if(filename_fields[1]!="ld" && filename_fields[1]!="c" && filename_fields[1]!="h" && filename_fields[1]!="S")
                files_with_invalid_extension.push(tabs[i].filename);
        }
        return {files_with_the_same_name,filenames_without_extension,c_files,s_files,ld_files,files_with_invalid_extension};
    }
    if(!('send_firmware_and_srcs_to____comp___make_game_data' in options)){
        options['send_firmware_and_srcs_to____comp___make_game_data']=(srcs,firmware)=>{};
    }
    var filter_gcc_logs=(logs)=>{
        let logs_with_filter=[]
        for(let i=1;i<logs.length;i++){
            if(logs[i]=="Performing interprocedural optimizations"){
                break;
            }
            logs_with_filter.push(logs[i]);
        }
        return logs_with_filter.join("\n");

    }

    let save_session=async (tabs, editor,sessions)=>{
        let session_to_save=[];
        for(let i=0;i<tabs.length;i++){
            editor.setSession(sessions[tabs[i].id]);
            let source = editor.getValue();
            session_to_save.push({"id":tabs[i].id,'filename':tabs[i].filename, 'content': source});

        }
        const cache = await caches.open("riscplay-ide-session");
        await cache.put(new Request('/session'),new Response(JSON.stringify(session_to_save)) );
    };
    let save_session_without_editor=async (tabs)=>{
        let session_to_save=[];
        for(let i=0;i<tabs.length;i++){
           
            session_to_save.push({"id":tabs[i].id,'filename':tabs[i].filename, 'content': tabs[i].content});

        }
        const cache = await caches.open("riscplay-ide-session");
        await cache.put(new Request('/session'),new Response(JSON.stringify(session_to_save)) );
    };
    let bigEndianToLittleEndian  =(uint32Array)=> {
        const result = new Uint32Array(uint32Array.length);
        const src = new DataView(uint32Array.buffer, uint32Array.byteOffset, uint32Array.byteLength);
        const dst = new DataView(result.buffer);

        for (let i = 0; i < uint32Array.length; i++) {
            dst.setUint32(i * 4, src.getUint32(i * 4, false), true);
        }

        return result;
    }
    return Alpine.reactive({
        send_firmware_and_srcs_to____comp___make_game_data:options.send_firmware_and_srcs_to____comp___make_game_data,
        set_function______send_firmware_and_srcs_to____comp___make_game_data(send_firmware_and_srcs_to____comp___make_game_data){
            this.send_firmware_and_srcs_to____comp___make_game_data=send_firmware_and_srcs_to____comp___make_game_data;
        },
        files_with_the_same_name:[],
        c_files:[],
        ld_files:[],
        s_files:[],
        files_with_invalid_extension:[],
        filenames_without_extension:[],
        
        files:[],
        tabs:[{"id":uuidv4(),'filename':"untitled" + 0, 'content':''}],
        sessions: {},
        elements_to_send_to_comp____ide_tab: [{"id":uuidv4(),'filename':"untitled" + 0, 'content':''}],
        activeFile: "main.c",

        editor: [{"id":uuidv4(),'filename':"untitled" + 0, 'content':''}],

        fileCounter: 1,

        output: "Ready",
        comp___ide_tab:null,
        renderIdeTab:true,
        compiler_error:false,
        compiler_logs:"",
        async init() {
            this.comp___ide_tab=comp___ide_tab({
                function_to_call_when_a_new_tab_is_created: this.newFile,
                function_to_call_when_reorder_is_called:this.reorder_is_called,
                function_to_call_when_tab_is_selected:this.switchFile,
                elements:this.elements_to_send_to_comp____ide_tab,
                function_to_call_when_compile_is_called:this.compile
            });
            while(true){
                await (new Promise(resolve => setTimeout(resolve, 100)));
                if (document.querySelector("#editor")) {
                    break;
                }
            }
            this.editor = ace.edit("editor");
            this.editor.setTheme("ace/theme/monokai");

            this.editor.setOptions({
                fontSize: "14px",
                showPrintMargin: false,
                showFoldWidgets: true,
                highlightActiveLine: true,
                displayIndentGuides: true,
                animatedScroll: true,
                scrollPastEnd: 0.2,
                behavioursEnabled: true,
                wrap: false,
                maxLines:25,
                minLines:25
            });

            this.editor.session.setTabSize(4);
            this.editor.session.setUseSoftTabs(true);

            /* Criar sessões dos arquivos */
            for (let i=0;i<this.files.length;i++) {

                this.sessions[this.files[i].id] = ace.createEditSession(
                    this.files[i].content,
                    "ace/mode/c_cpp"
                );

                this.sessions[this.files[i].id].setTabSize(4);
                this.sessions[this.files[i].id].setUseSoftTabs(true);
            }

            this.activeFile=this.files[0].id;
            this.editor.setSession(this.sessions[this.activeFile]);
            this.tabs.push(this.files[0])
            this.renderIdeTab++;
        },


        /* =================================
           TROCAR ARQUIVO
        ================================= */

        switchFile(id) {

            this.activeFile = id;
            try{
                this.editor.setSession(this.sessions[id]);
            }
            catch{

            }

        },


        /* =================================
           NOVO ARQUIVO
        ================================= */

        newFile(file0) {

            this.files.push(file0)

            this.sessions[file0.id] = ace.createEditSession(
                file0.content,
                "ace/mode/c_cpp"
            );

            this.sessions[file0.id].setTabSize(4);
            this.sessions[file0.id].setUseSoftTabs(true);

            this.switchFile(file0.id);
            let ret_of_validation=validate_tabs(this.files);
            this.files_with_the_same_name=ret_of_validation.files_with_the_same_name;
            this.filenames_without_extension=ret_of_validation.filenames_without_extension;
            this.c_files=ret_of_validation.c_files;
            this.s_files=ret_of_validation.s_files;
            this.ld_files=ret_of_validation.ld_files;
        },
        reorder_is_called(tabs){


        },

        /* =================================
           COMPILE
        ================================= */

        async compile(tabs) {
            this.compiler_logs=""
            this.compiler_error=false;
            this.output="Compiling";
            var logs=[];
            if(gcc_module==null){
                gcc_module=await import('./load_gcc_riscv_toolchain.js')
            }
            save_session(tabs,this.editor,this.sessions);
            this.editor.setSession(this.sessions[this.activeFile]);

            let ret_of_validation=validate_tabs(tabs);
            this.files_with_the_same_name=ret_of_validation.files_with_the_same_name;
            this.filenames_without_extension=ret_of_validation.filenames_without_extension;
            this.c_files=ret_of_validation.c_files;
            this.s_files=ret_of_validation.s_files;
            this.ld_files=ret_of_validation.ld_files;
            this.files_with_invalid_extension=ret_of_validation.files_with_invalid_extension;
            if( this.c_files.length>1  || this.c_files.length==0  || 
                this.s_files.length>1  || this.s_files.length==0  ||
                this.ld_files.length>1 || this.ld_files.length==0 ||
                this.files_with_invalid_extension.length>0        ||
                this.filenames_without_extension.length>0         ||
                this.files_with_the_same_name>0)
                return;
            let h_files=[]
            let files_to_compile={}
            for(let i=0;i<tabs.length;i++){
                this.editor.setSession(this.sessions[tabs[i].id]);
                let source = this.editor.getValue();
                let filename_fields=tabs[i].filename.split(".");
                if(filename_fields[1]=='h' || filename_fields[1]=='H'){
                    h_files.push({'name':tabs[i].filename,'src':source})
                }
                files_to_compile[tabs[i].filename]=source;
            }
            

            this.editor.setSession(this.sessions[this.activeFile]);
            let comp=await gcc_module.loadCompile(logs)
            
            let c_file= {'name':this.c_files[0],'src':files_to_compile[this.c_files[0]]};
            let s_file={'name': this.s_files[0],'src':files_to_compile[this.s_files[0]]};
            let ld_file={'name': this.ld_files[0],'src':files_to_compile[this.ld_files[0]]};
            
            let compiled_file = await gcc_module.compileFirmware(
                c_file,h_files,s_file.src,ld_file.src,
                comp.cc1,comp.assembler,comp.assemblerStartup,comp.linker,comp.objcopy,comp.libraries
            );
            let logs_with_filter=filter_gcc_logs(logs);
            
            if(logs_with_filter==""){
                let compiled_file__little_endian=bigEndianToLittleEndian(compiled_file);
                let srcs=[c_file].concat(h_files).concat([s_file,ld_file])
                this.send_firmware_and_srcs_to____comp___make_game_data(srcs,compiled_file__little_endian);
            }
            else{
                this.compiler_logs=logs_with_filter;
                this.compiler_error=true;
            }
            this.output="Ready";
        },
        async recv_srcs_from____comp___make_game_data(srcs){

            this.renderIdeTab = false;
            let tabs=[]
            for(let i=0;i<srcs.length;i++){
                tabs.push({"id":uuidv4(),'filename':srcs[i].name , 'content':srcs[i].src});
            }
            await save_session_without_editor(tabs);
            //await this.$nextTick();
            this.comp___ide_tab=comp___ide_tab({
                function_to_call_when_a_new_tab_is_created: this.newFile,
                function_to_call_when_reorder_is_called:this.reorder_is_called,
                function_to_call_when_tab_is_selected:this.switchFile,
                elements:this.elements_to_send_to_comp____ide_tab,
                function_to_call_when_compile_is_called:this.compile
            });
            //await this.$nextTick();

            this.renderIdeTab = true;
            this.files=[];
            console.log("recv_srcs_from____comp___make_game_data")
        }

    })
}
