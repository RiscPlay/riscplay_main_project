
function memory_ctrl(mapper_ins) {


    // Endereço em bytes -> índice da word
    function address(addr) {
        return (addr >>> 2);
    }

    // Seleção do byte dentro da word
    function byteSel(addr) {
        return addr & 3;
    }

    // Conversão da word física para o formato lógico RISC-V
    function physicalToLogical(word) {
        return (
            ((word & 0x000000FF) << 24) |
            ((word & 0x0000FF00) << 8)  |
            ((word & 0x00FF0000) >>> 8) |
            ((word & 0xFF000000) >>> 24)
        ) >>> 0;
    }

    // Conversão da word lógica RISC-V para SRAM física
    function logicalToPhysical(word) {
        return physicalToLogical(word);
    }

    // Leitura física de uma word
    function readPhysical(addr) {
        return mapper_ins.get(address(addr));
    }

    // Escrita física de uma word
    function writePhysical(addr, value) {
        mapper_ins.set(address(addr),value >>> 0);
    }

    // Leitura de 8 bits
    function read8(addr) {
        const word = readPhysical(addr);
        const shift = (3 - byteSel(addr)) * 8;

        return (word >>> shift) & 0xFF;
    }

    // Leitura de 16 bits
    function read16(addr) {
        const word = readPhysical(addr);
        const logical = physicalToLogical(word);

        const shift = (addr & 2) * 8;

        return (logical >>> shift) & 0xFFFF;
    }

    // Leitura de 32 bits
    function read32(addr) {
        return physicalToLogical(readPhysical(addr));
    }

    // Escrita de 8 bits
    function write8(addr, value) {
        const index = address(addr);
        const shift = (3 - byteSel(addr)) * 8;
        const mask = (0xFF << shift) >>> 0;
        mapper_ins.set(index,  ((mapper_ins.get(index) & (~mask)) |((value & 0xFF) << shift)) >>> 0);
    }

    // Escrita de 16 bits
    function write16(addr, value) {
        const index = address(addr);
        const logical = physicalToLogical(mapper_ins.get(index));

        const shift = (addr & 2) * 8;
        const mask = (0xFFFF << shift) >>> 0;

        const updated = (
            (logical & (~mask)) |
            ((value & 0xFFFF) << shift)
        ) >>> 0;

        mapper_ins.set(index,logicalToPhysical(updated));
    }

    // Escrita de 32 bits
    function write32(addr, value) {
        writePhysical(addr, logicalToPhysical(value));
    }

    return {
        read8,
        read16,
        read32,
        write8,
        write16,
        write32,


        getWord: (index) => mapper_ins.get(index),
        setWord: (index, value) => mapper_ins.set(index,value >>> 0),

        readPhysical,
        writePhysical
    };
}
