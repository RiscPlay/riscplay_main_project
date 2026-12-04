.section .init
.global _start

_start:
    la sp, _stack_top

    la a0, _sbss
    la a1, _ebss

clear_bss_loop:
    bge a0, a1, call_main
    sw zero, 0(a0)
    addi a0, a0, 4
    j clear_bss_loop

call_main:
    call main

hang:
    j hang