
#include <stdint.h>

#define DATA_ADDRESS  ((volatile float *)0x80002400)
#define NUM_VALUES    256

int main(void)
{
    const float r = 3.99f;
    float x = 0.123456f;

    volatile float *memory = DATA_ADDRESS;

    for (uint32_t i = 0; i < NUM_VALUES; i++)
    {
        x = r * x * (1.0f - x);

        memory[i] = x;
    }

    while (1)
    {
    }

    return 0;
}
