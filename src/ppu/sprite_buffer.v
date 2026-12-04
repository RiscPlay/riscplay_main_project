
module sprite_buffer(
    input clk,

    // Porta A: acesso de 8 bits
    input  [13:0] addr_a,
    input  [7:0]  din_a,
    input         wre_a,
    output [7:0]  dout_a,

    // Porta B: acesso de 8 bits
    input  [13:0] addr_b,
    input  [7:0]  din_b,
    input         wre_b,
    output [7:0]  dout_b,

    // Porta de escrita de 32 bits
    input  [11:0]  addr_32,
    input  [31:0] din_32,
    input         wre_32,
    input  [3:0]  mask_32
);

    // Saidas das quatro memorias
    wire [7:0] dout_a_0;
    wire [7:0] dout_a_1;
    wire [7:0] dout_a_2;
    wire [7:0] dout_a_3;

    wire [7:0] dout_b_0;
    wire [7:0] dout_b_1;
    wire [7:0] dout_b_2;
    wire [7:0] dout_b_3;

    // Endereco compartilhado da porta A
    wire [11:0] addr_a_internal;

    assign addr_a_internal = wre_32 ? addr_32 : addr_a[13:2];

    // Dados compartilhados da porta A
    wire [7:0] din_a_0;
    wire [7:0] din_a_1;
    wire [7:0] din_a_2;
    wire [7:0] din_a_3;

    assign din_a_0 = wre_32 ? din_32[31:24] : din_a;
    assign din_a_1 = wre_32 ? din_32[23:16] : din_a;
    assign din_a_2 = wre_32 ? din_32[15:8]  : din_a;
    assign din_a_3 = wre_32 ? din_32[7:0]   : din_a;
    
    /********
    assign din_a_0 = wre_32 ? din_32[7:0]   : din_a;
    assign din_a_1 = wre_32 ? din_32[15:8]  : din_a;
    assign din_a_2 = wre_32 ? din_32[23:16] : din_a;
    assign din_a_3 = wre_32 ? din_32[31:24] : din_a;
*****/
    // Write enable da porta A
    wire [3:0] wre_a_mem;

    assign wre_a_mem[0] = mask_32[0] ? wre_32 : (wre_a && addr_a[1:0] == 2'b00);
    assign wre_a_mem[1] = mask_32[1] ? wre_32 : (wre_a && addr_a[1:0] == 2'b01);
    assign wre_a_mem[2] = mask_32[1] ? wre_32 : (wre_a && addr_a[1:0] == 2'b10);
    assign wre_a_mem[3] = mask_32[1] ? wre_32 : (wre_a && addr_a[1:0] == 2'b11);
/**********
    // Write enable da porta B
    wire [3:0] wre_b_mem;

    assign wre_b_mem[0] = wre_b && (addr_b[1:0] == 2'b00);
    assign wre_b_mem[1] = wre_b && (addr_b[1:0] == 2'b01);
    assign wre_b_mem[2] = wre_b && (addr_b[1:0] == 2'b10);
    assign wre_b_mem[3] = wre_b && (addr_b[1:0] == 2'b11);
**************/
    // Memoria 0
    Gowin_DPB__Sprite_BUFFER mem0(
        .clka(clk),
        .ada(addr_a_internal),
        .dina(din_a_0),
        .douta(dout_a_0),
        .wrea(wre_a_mem[0]),
         /***********
        .clkb(clk),
        .adb(addr_b[13:2]),
        .dinb(din_b),
        .doutb(dout_b_0),
        .wreb(wre_b_mem[0]),
************/
        .ocea(1'b1),
        .cea(1'b1),
        .reseta(1'b0)
        /************
        .oceb(1'b1),
        .ceb(1'b1),
        .resetb(1'b0)
        *******/
    );

    // Memoria 1
    Gowin_DPB__Sprite_BUFFER mem1(
        .clka(clk),
        .ada(addr_a_internal),
        .dina(din_a_1),
        .douta(dout_a_1),
        .wrea(wre_a_mem[1]),
/******
        .clkb(clk),
        .adb(addr_b[13:2]),
        .dinb(din_b),
        .doutb(dout_b_1),
        .wreb(wre_b_mem[1]),
*********/
        .ocea(1'b1),
        .cea(1'b1),
        .reseta(1'b0)
        /********
        .oceb(1'b1),
        .ceb(1'b1),
        .resetb(1'b0)
        ******/
    );

    // Memoria 2
    Gowin_DPB__Sprite_BUFFER mem2(
        .clka(clk),
        .ada(addr_a_internal),
        .dina(din_a_2),
        .douta(dout_a_2),
        .wrea(wre_a_mem[2]),

        .clkb(clk),
        .adb(addr_b[13:2]),
     /**********
        .dinb(din_b),
        .doutb(dout_b_2),
        .wreb(wre_b_mem[2]),
**********/
        .ocea(1'b1),
        .cea(1'b1),
        .reseta(1'b0)
        /********
        .oceb(1'b1),
        .ceb(1'b1),
        .resetb(1'b0)
        *******/
    );

    // Memoria 3
    Gowin_DPB__Sprite_BUFFER mem3(
        .clka(clk),
        .ada(addr_a_internal),
        .dina(din_a_3),
        .douta(dout_a_3),
        .wrea(wre_a_mem[3]),
        /************
        .clkb(clk),
        .adb(addr_b[13:2]),
        .dinb(din_b),
        .doutb(dout_b_3),
        .wreb(wre_b_mem[3]),
*********/
        .ocea(1'b1),
        .cea(1'b1),
        .reseta(1'b0)
        /***********
        .oceb(1'b1),
        .ceb(1'b1),
        .resetb(1'b0)
        ********/
    );

    // Multiplexacao da saida A
    assign dout_a =
        (addr_a[1:0] == 2'b00) ? dout_a_0 :
        (addr_a[1:0] == 2'b01) ? dout_a_1 :
        (addr_a[1:0] == 2'b10) ? dout_a_2 :
                                 dout_a_3;
/***
    // Multiplexacao da saida B
    assign dout_b =
        (addr_b[1:0] == 2'b00) ? dout_b_0 :
        (addr_b[1:0] == 2'b01) ? dout_b_1 :
        (addr_b[1:0] == 2'b10) ? dout_b_2 :
                                 dout_b_3;
****/
endmodule
