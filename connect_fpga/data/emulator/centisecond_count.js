function centisecond_count(){
    time_when_happened_the_reset=0;
    return {
        reset(){
            time_when_happened_the_reset= Date.now();
        },
        get(addr){
            return ((Date.now()/10)-(time_when_happened_the_reset/10))>>>0;
        }
        
    }
}