let countdown =
document.getElementById("countdown");

let seconds = 4;
countdown.innerHTML ="Redirecting in " + seconds + " seconds";

let timer = setInterval(function(){
    seconds--;
    countdown.innerHTML =
    "Redirecting in " + seconds + " seconds";

    if(seconds<=0){
        clearInterval(timer)
        window.location.href = "home.html";
    }


},1000);

let skipButton = document.getElementById("skipButton");
skipButton.onclick = function(){

    window.location.href = "home.html";

}

