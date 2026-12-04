function emulator_high_level() {
    var comp___make_game_data____inst0 = comp___make_game_data(
        {
            'addr_serv': __EMULAT0R_HIGH_LEVEL_ADDR__
        }
    );
    var comp___ide___inst0 = comp___ide(
        {
            addr_serv: this.addr_serv,
        }
    )
    comp___make_game_data____inst0.set_function______send_srcs_to____comp___ide((async (srcs) => { comp___ide___inst0.recv_srcs_from____comp___make_game_data(srcs) }));
    comp___ide___inst0.set_function______send_firmware_and_srcs_to____comp___make_game_data(((srcs, firmware) => { comp___make_game_data____inst0.recv_firmware_and_srcs_from____comp___ide(srcs, firmware) }));
    return {
        n_cicles_to_run: 100,
        comp___ide___inst0: comp___ide___inst0,
        comp___make_game_data____inst0: comp___make_game_data____inst0,
        run_forever: false,
        keep_running: { is_ok: false },
        fullscreen: false,
        running_simulation_status: null,
        async run_n_cicles() {
            await emulationHighLevelApi.run_processor_n_cycles(this.n_cicles_to_run);
        },

        async onRunForeverChange() {
            this.keep_running['is_ok'] = this.run_forever
            if (this.run_forever) {
                this.running_simulation_status = emulationHighLevelApi.run_processor_n_cycles(0, this.keep_running);
            }
            else if (this.running_simulation_status != null)
                await this.run_emulation;

        },
        openTutorial() {
            bootstrap.Modal.getOrCreateInstance(
                this.$refs.tutorialModal
            ).show();
        },
        async downloadFile(url, filename = "data.json") {
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = blobUrl;
            a.download = filename;

            document.body.appendChild(a);
            a.click();
            a.remove();

            setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        }
    }
}