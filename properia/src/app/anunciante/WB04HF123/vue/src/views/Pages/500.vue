<template>
    <div class="abs-center wd-xl">
        <!-- START card-->
        <div class="text-center mb-4">
            <div class="mb-3">
                <em class="fa fa-wrench fa-5x text-muted"></em>
            </div>
            <div class="text-lg mb-3">500</div>
            <p class="lead m-0">Oh! Something went wrong :(</p>
            <p>Don't worry, we're now checking this.</p>
            <p>In the meantime, please try one of those links below or come back in a moment</p>
        </div>
        <ul class="list-inline text-center text-sm mb-4">
            <li class="list-inline-item">
                <router-link class="text-muted" to="/dashboardv1">Go to App</router-link>
            </li>
            <li class="text-muted list-inline-item">|</li>
            <li class="list-inline-item">
                <router-link class="text-muted" to="/login">Login</router-link>
            </li>
            <li class="text-muted list-inline-item">|</li>
            <li class="list-inline-item">
                <router-link class="text-muted" to="/register">Register</router-link>
            </li>
        </ul>
        <div class="p-3 text-center">
            <span class="mr-2">&copy;</span>
            <span>2020</span>
            <span class="mr-2">-</span>
            <span>Angle</span>
            <br/>
            <span>Bootstrap Admin Template</span>
        </div>
    </div>
</template>
