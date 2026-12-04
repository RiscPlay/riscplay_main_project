function comp___ide_tab(options) {
    let elements=options.elements
    //options.function_to_call_when_tab_is_selected(element.id);

    //options.function_to_call_when_a_new_tab_is_created(element);
    let load_session= async()=>{
        const cache = await caches.open("riscplay-ide-session");
        let response = await cache.match(new Request('/session'));
        if(response){
            return await response.json();
        }
        else{
            return  [{"id":uuidv4(),'filename':"untitled" + 0, 'content':''}];
        }
    }
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    return Alpine.reactive({
        active: null,
        tabs:[],
        editing: null,
        editName: '',

        contextTab: null,
        menuX: 0,
        menuY: 0,
        function_to_call_when_tab_is_selected:options.function_to_call_when_tab_is_selected,// options.function_to_call_when_tab_is_selected,
        function_to_call_when_a_new_tab_is_created:options.function_to_call_when_a_new_tab_is_created,
        function_to_call_when_reorder_is_called:options.function_to_call_when_reorder_is_called,
        function_to_call_when_compile_is_called:options.function_to_call_when_compile_is_called,
        renderKey: 0,
        fileCounter:1,
        async init(){
            await load_session();
            let elements= await load_session();
            this.active=elements[0].id;
            this.tabs=elements;
            for (let i=0;i<elements.length;i++){
                this.function_to_call_when_a_new_tab_is_created(elements[i]);

                this.selectTab(elements[i].id);
            }
            await sleep(100);

            if(elements.length>0)
                this.selectTab(elements[0].id);
            await sleep(100);
        },
        add_new_tab(){
            const element =  {"id":uuidv4(),'filename':"untitled" + this.fileCounter++, 'content':''};
            this.tabs.push(element);
            this.selectTab(element.id);
            
            this.function_to_call_when_a_new_tab_is_created(element);
        },
        // Seleciona uma aba
        selectTab(id) {
            if (this.editing === id) return;
            this.active = id;
            this.closeMenu();
            this.function_to_call_when_tab_is_selected(id);
        },

        // Inicia renomeação
        renameTab(tab) {
            this.closeMenu();
            this.editing = tab.id;
            this.editName = tab.filename;

            this.$nextTick(() => {
                this.$refs.renameInput?.focus();
                this.$refs.renameInput?.select();
            });
        },

        // Confirma renomeação
        confirmRename() {
            const tab =  this.tabs.find(t => t.id === this.editing);

            if (tab && this.editName.trim()) {
                tab.filename = this.editName.trim().normalize('NFD')
                                                   .replace(/[\u0300-\u036f]/g, '') 
                                                   .replace(/[^a-zA-Z0-9_.]/g, '')  // Mantém letras, números, _ e .
                                                   .replace(/\.(?=.*\.)/g, '')    // Remove pontos extras
                                                   .replace(/\.([^.]+)/g, (match, ext) => '.' + ext.toLowerCase().replace(/s/g, 'S'));
            }

            this.editing = null;
        },

        // Cancela renomeação
        cancelRename() {
            this.editing = null;
        },

        // Abre menu contextual
        openMenu(event, tab) {
            this.contextTab = tab.id;

            const menuWidth = 160;
            const menuHeight = 42;

            this.menuX = Math.min(event.clientX, window.innerWidth - menuWidth - 5);
            this.menuY = Math.min(event.clientY, window.innerHeight - menuHeight - 5);
        },

        closeMenu() {
            this.contextTab = null;
        },

        // Exclui uma aba
        deleteTab() {
            const index = this.tabs.findIndex(
                t => t.id === this.contextTab
            );

            if (index === -1) return false;

            const wasActive = this.active === this.contextTab;

            this.tabs.splice(index, 1);

            if (wasActive) {
                this.active = this.tabs.length
                    ? this.tabs[Math.min(index, this.tabs.length - 1)].id
                    : null;
            }

            if (this.editing === this.contextTab) {
                this.editing = null;
            }

            this.closeMenu();
            this.renderKey++;
            return true;
        },
        // Sincroniza o array com a ordem visual
        reorder(item, position) {
            const oldIndex = this.tabs.findIndex(t => t.id === item);

            if (oldIndex === -1) return;

            const moved = this.tabs.splice(oldIndex, 1)[0];

            this.tabs.splice(position, 0, moved);

            // Atualiza o x-for após a mudança de ordem
            this.renderKey++;

            this.function_to_call_when_reorder_is_called(this.tabs);
        },
        compile(){
            this.function_to_call_when_compile_is_called(this.tabs)
        }
    });
}