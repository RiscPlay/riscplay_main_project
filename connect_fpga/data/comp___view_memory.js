async function recv_data_from_endpoint_http_or_uart(addr_serv, addr_hex, length) {
    if (addr_serv !== __UART_ADDR__ && addr_serv!=__EMULAT0R_HIGH_LEVEL_ADDR__) {
        try {
            const res = await fetch(addr_serv + "/recv_data?n=" + (length) + "&addr=" + addr_hex);
            total_recv = total_to_req + total_recv;
            const buffer = await res.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            return bytes;
        }
        catch {
            return null;
        }
    }
    else if(addr_serv == __UART_ADDR__) {
        const addr = parseInt(addr_hex, 16) >>> 0;
        try {
            let ret = await uart_protocol.recv_uint8_vector_from_fpga(addr, length);
            if (ret.success == false) {
                return null;
            }
            else {
                return ret.body;
            }
        }
        catch {
            return null;
        }
    }
    else if(addr_serv==__EMULAT0R_HIGH_LEVEL_ADDR__){
        return get_data(addr_hex,length);
    }
}

function comp___view_memory(options) {

    return {
        memory: [],
        last_memory_addr_that_user_sent_to_get_memory: 0,
        memory_view: {
            "mem": []
        },
        highlight_addr: "",
        highlight_pos: 0,
        error_msg: "",
        display_format: "hexadecimal__format___little_endian",
        amount_to_read: "",
        addr_of_the_memory_to_watch: "",
        addr_serv:options.addr_serv,
        format_memory(highlight_pos) {
            var cells = [];
            var word_32bits_hexa = ""
            var memory_address_of_the_word = this.last_memory_addr_that_user_sent_to_get_memory;
            for (let i = 0; i < this.memory.length; i++) {
                word_32bits_hexa = word_32bits_hexa + this.memory[i];
                if (word_32bits_hexa.length == 4)
                    word_32bits_hexa = word_32bits_hexa + "_";
                if (word_32bits_hexa.length == 9) {
                    var style = "cursor: pointer; white-space: nowrap;   display: inline-block;"
                    if (cells.length % 2 == 0)
                        var cell_class = "text-body";
                    else
                        var cell_class = "text-body-secondary";
                    if (cells.length == highlight_pos) {
                        cell_class = " text-black";
                        style = style + " background-color: var(--bs-lightgray-200); "
                    }

                    style = style + " margin-right:2ch; margin-left:2ch;"
                    var sixteen_bits_signed = hexToSigned16Pair(word_32bits_hexa);
                    var eight_bits_signed = hexToSigned8Array(word_32bits_hexa);
                    var word_32bits_hexa___little_endian = word_32bits_hexa[7] + word_32bits_hexa[8] + word_32bits_hexa[5] +
                        word_32bits_hexa[6] + "_" + word_32bits_hexa[2] + word_32bits_hexa[3] + word_32bits_hexa[0] +
                        word_32bits_hexa[1];

                    cells.push({
                        "hexadecimal__format___little_endian": word_32bits_hexa___little_endian,
                        "hexadecimal__format___big_endian": word_32bits_hexa,
                        "sixteenbits_signed__format": sixteen_bits_signed.low + "  " + sixteen_bits_signed.high,
                        "eightbits_signed__format": eight_bits_signed[0] + "  " + eight_bits_signed[1] + "  " +
                            eight_bits_signed[2] + "  " + eight_bits_signed[3],
                        "class": cell_class,
                        "style": style,
                        "memory_address_of_the_word": memory_address_of_the_word
                    });
                    memory_address_of_the_word = memory_address_of_the_word + 1;
                    word_32bits_hexa = "";
                }
            }
            this.memory_view.mem = cells
            this.highlight_pos = highlight_pos;
            this.highlight_addr = cells[highlight_pos].memory_address_of_the_word.toString(16);;
        },
        async recvData() {
            var total_recv = 0;
            this.memory = [];
            var initial_addr = this.addr_of_the_memory_to_watch;
            this.last_memory_addr_that_user_sent_to_get_memory = parseInt(this.addr_of_the_memory_to_watch, 16);
            while (true) {
                var total_to_req = 0;
                if ((this.amount_to_read - total_recv) > 64) total_to_req = 64;
                else total_to_req = this.amount_to_read - total_recv;
                const res = await recv_data_from_endpoint_http_or_uart(this.addr_serv, initial_addr, (total_to_req * 4));
                total_recv = total_to_req + total_recv;
                const bytes = res;

                const hex = Array.from(bytes).map(b =>
                    b.toString(16).padStart(2, '0').toUpperCase()
                );
                for (let i = 0; i < hex.length; i++)
                    this.memory.push(hex[i]);
                initial_addr = (parseInt(initial_addr, 16) + 64).toString(16).toUpperCase();
                if (total_recv == this.amount_to_read) break;
            }
            this.format_memory(0);
        },
        movehighlight(inc_highlight_pos) {
            if ((this.highlight_pos + inc_highlight_pos) >= 0 && (this.highlight_pos + inc_highlight_pos) < this.memory_view.mem.length)
                this.format_memory(this.highlight_pos + inc_highlight_pos);
        }
    };
}
