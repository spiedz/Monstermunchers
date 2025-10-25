
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8" data-next-head="">
    <meta name="viewport" content="width=device-width, initial-scale=1" data-next-head="">
    <title data-next-head="">VidZee</title>
    <meta name="description" content="Fast, Reliable, and Scalable – The Streaming API You Need" data-next-head="">
    <!-- Favicon Link -->
    <link rel="icon" type="image/x-icon" href="/favicon.ico">
    <!-- Optional SVG Favicon for modern browsers -->
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="preload" href="/_next/static/media/2d141e1a38819612-s.p.woff2" as="font" type="font/woff2" crossorigin="anonymous" data-next-font="size-adjust">
    <link rel="preload" href="_next/static/css/75767f8556c9f61f.css" as="style">
    <link href="index.css" rel="stylesheet" data-next-head="">
    <link rel="stylesheet" href="_next/static/css/75767f8556c9f61f.css" data-n-p="">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" integrity="sha512-DTOQO9RWCH3ppGqcWaEA1BIZOC6xxalwEsw9c2QQeAIftl+Vegovlnee1c9QX4TctnWMn13TZye+giMm8e2LwA==" crossorigin="anonymous" referrerpolicy="no-referrer" />
    <script src="https://cdn.lordicon.com/lordicon.js"></script>
    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-VP0696T8WV"></script>
    <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-VP0696T8WV');
    </script>
    <style>
        .nav.buttons .nav-link {
            cursor: pointer;
            padding: 8px 16px;
            border: 1px solid #ccc;
            background: #fff;
            color: #333;
            margin-right: 10px;
        }

        .nav.buttons .nav-link.active {
            background: #0074D9;
            color: white;
            border-color: #0074D9;
        }

        .logo-container {
            text-align: center;
        }
        
        .logo {
            font-size: 40px;
            font-weight: bold;
            background: linear-gradient(45deg, #8a2be2, #6a5acd, #00bfff, #87ceeb);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            text-shadow: 0px 3px 8px rgba(138, 43, 226, 0.3);
            letter-spacing: -2px;
            line-height: 1;
        }

        header .wrapper {
            padding: 10px 0;
        }

        .code-example-box {
            background-color: #2a1b3d; /* Dark violet/purple background */
            color: #d4d4d4; /* Light text for contrast */
            border: 1px solid #4b3a6b;
            border-radius: 4px;
            padding: 15px;
            margin: 10px 0;
            font-family: 'Consolas', 'Courier New', monospace;
            font-size: 14px;
            line-height: 1.5;
            white-space: pre; /* Preserve whitespace */
            overflow-x: auto; /* Reintroduce horizontal scrollbar */
            word-wrap: normal; /* Prevent word breaking */
        }

        .code-example-box pre {
            margin: 0;
        }

        .code-example-box code {
            font-family: 'Consolas', 'Courier New', monospace;
        }

        /* Syntax highlighting inspired by VS Code */
        .code-example-box .keyword {
            color: #569cd6; /* Blue for keywords */
        }
        .code-example-box .string {
            color: #ce9178; /* Orange for strings */
        }
        .code-example-box .number {
            color: #b5cea8; /* Green for numbers */
        }
        .code-example-box .comment {
            color: #6a9955; /* Green for comments */
        }
        .code-example-box .function {
            color: #dcdcaa; /* Yellow for functions */
        }
        .code-example-box .property {
            color: #9cdcfe; /* Light blue for properties */
        }
    </style>
</head>

<body>
    <div id="__next">
        <style data-emotion="css 1dt2qa2">
            .css-1dt2qa2{font-family:'Space Grotesk','Space Grotesk Fallback',sans-serif;font-style:normal;}
        </style>
        <div class="p-r flex flex-col h-full MuiBox-root css-1dt2qa2">
            <style data-emotion="css 1jl5sa">
                .css-1jl5sa{position:absolute;top:0;right:0;bottom:0;left:0;color:hsl(240 3.7% 15.9%);}
            </style>
            <div class="MuiBox-root css-1jl5sa">
                <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <pattern id="smallGrid" width="8" height="8" patternUnits="userSpaceOnUse">
                            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="currentColor" stroke-width="0.5"></path>
                        </pattern>
                        <pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse">
                            <rect width="80" height="80" fill="url(#smallGrid)"></rect>
                            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="currentColor" stroke-width="1"></path>
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)"></rect>
                </svg>
            </div>
            <header class="d-flex align-items-center">
                <div class="container">
                    <div class="wrapper d-flex align-items-center justify-content-between">
                        <a href="/" class="logo d-flex align-items-center">
                            <div class="logo-container">
                                <div class="logo">VidZee</div>
                            </div>
                        </a>
                        <ul class="d-flex">
                            <li><a href="#features">Features</a></li>
                            <li><a href="#api">API</a></li>
                        </ul>
                    </div>
                </div>
            </header>
            <main class="flex-grow-1 position-relative z-1">
                <div class="container">
                    <section class="hero text-center d-flex align-items-center flex-column">
                        <h1 class="major-color" style="line-height:1.2"><span class="font-semibold text-transparent bg-clip-text bg-gradient-to-br">Video Streaming API</span><br><span>With No Ads</span></h1>
                        <p class="mt-3 sub-text"><b>VidZee</b> offers lightning-fast, up-to-date streaming for movies and tv shows, seamlessly integrating with your website through our embed links</p>
                    </section>
                </div>
                <section id="demo-player">
                    <div class="container">
                        <div class="wrapper">
                            <ul class="nav my-4 buttons">
                                <li class="nav-item" role="presentation">
                                    <button class="nav-link active" type="movie">Movie Player</button>
                                </li>
                                <li class="nav-item" role="presentation">
                                    <button class="nav-link" type="tv">Series Player</button>
                                </li>
                                <li class="nav-item" role="presentation">
                                    <button class="nav-link" type="4k">4K Player</button>
                                </li>
                            </ul>
                            <div class="tab-content mt-3">
                                <div class="d-flex series justify-content-center demo">
                                    <div class="form-group d-flex" id="inputs">
                                        <input id="id" type="text" class="form-control text-center form-control-lg" placeholder="IMDb or TMDB" value="1064213">
                                        <input id="season" type="number" class="form-control text-center form-control-lg" placeholder="Season Number" value="1" style="display: none;">
                                        <input id="episode" type="number" class="form-control text-center form-control-lg" placeholder="Episode Number" value="1" style="display: none;">
                                    </div>
                                </div>
                                <input type="text" class="form-control text-center" id="embed" readonly="" value="https://player.vidzee.wtf/embed/movie/1064213">
                                <div class="d-flex player-main mt-3">
                                    <iframe src="https://player.vidzee.wtf/embed/movie/1064213" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="origin"></iframe>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                <section class="section-padding" id="features">
                    <div class="container">
                        <h2 class="section-title"><span class="major-color">Deliver an optimized</span> <span class="font-semibold text-transparent bg-clip-text bg-gradient-to-br">User Experience</span></h2>
                        <p class="sub-text my-3">There are plenty of essential features optimized to provide the best user experience.</p>
                        <div class="row mt-5">
                            <div class="col shadow-md col-12 col-sm-6 col-lg-3 pb-4 ex-box more-height">
                                <div class="rounded p-3">
                                    <lord-icon class="feature-ico" src="https://cdn.lordicon.com/islwbrad.json" target="div" trigger="loop-on-hover" colors="primary:#4be1ec,secondary:#cb5eee"></lord-icon>
                                    <h5 class="mt-auto">Auto Update</h5>
                                    <div class="text-muted">Links are automatically updated with new or better quality as soon as they are available online.</div>
                                </div>
                            </div>
                            <div class="col shadow-md col-12 col-sm-6 col-lg-3 pb-4 ex-box more-height">
                                <div class="rounded p-3">
                                    <lord-icon class="feature-ico" src="https://cdn.lordicon.com/zcpmxjfa.json" target="div" trigger="loop-on-hover" colors="primary:#4be1ec,secondary:#cb5eee"></lord-icon>
                                    <h5 class="mt-auto">Responsive</h5>
                                    <div class="text-muted">The player is responsive and can work on every Desktop, Mobile, Tablet without problem.</div>
                                </div>
                            </div>
                            <div class="col shadow-md col-12 col-sm-6 col-lg-3 pb-4 ex-box more-height">
                                <div class="rounded p-3">
                                    <lord-icon class="feature-ico" src="https://cdn.lordicon.com/xadjsctc.json" target="div" trigger="loop-on-hover" colors="primary:#4be1ec,secondary:#cb5eee"></lord-icon>
                                    <h5 class="mt-auto">High Quality</h5>
                                    <div class="text-muted">The quality of the links is the latest available, mostly are 1080p and 4K for some of the Movies.</div>
                                </div>
                            </div>
                            <div class="col shadow-md col-12 col-sm-6 col-lg-3 pb-4 ex-box more-height">
                                <div class="rounded p-3">
                                    <lord-icon class="feature-ico" src="https://cdn.lordicon.com/xvuzxnig.json" target="div" trigger="loop-on-hover" colors="primary:#4be1ec,secondary:#cb5eee"></lord-icon>
                                    <h5 class="mt-auto">Fast Streaming Servers</h5>
                                    <div class="text-muted">The player includes a list of fastest streaming servers, users can easily optional.</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                <section class="section-padding" id="api">
                    <div class="container">
                        <h2 class="section-title"><span class="font-semibold text-transparent bg-clip-text bg-gradient-to-br">API</span> Documentation</h2>
                        <div class="sub-text">Detailed representation of the API endpoints for <b>VidZee</b> includes comprehensive information regarding the available methods, request formats, required parameters and optional parameters.</div>
                        <div class="row mt-4">
                            <div class="mx-auto col-12 col-lg-6 p-3">
                                <div class="accordion">
                                    <div class="card">
                                        <div class="card-header p-2">
                                            <h5 class="mb-0"><button class="btn btn-card w-100 text-left" type="button" data-target="#api-Movie" aria-expanded="false" aria-controls="api-Movie"><b>Movie Embed URL</b></button></h5></div>
                                        <div id="api-Movie" aria-labelledby="api-Movie" data-parent="#api-Movie">
                                            <div class="card-body">
                                                <div class="copy-quote mb-2 d-flex align-items-center">
                                                    <h6 class="mr-2 my-0 ">Endpoint</h6>
                                                    <div class="copy-text">
                                                        <input type="text" class="text" readonly="" value="https://player.vidzee.wtf/embed/movie/{id}">
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>
                                                <h6>Valid parameters:</h6>
                                                <p>-
                                                    <!-- -->{id}
                                                    <!-- --><span class="text-danger">required</span> - from <a href="https://imdb.com" target="_blank">imdb.com</a> or <a href="https://themoviedb.com" target="_blank">themoviedb.com</a>, imdb id must have <b class="text-warning">tt</b>                                                    prefix.</p>
                                                
                                                <h6>Examples</h6>
                                                <p>https://player.vidzee.wtf/embed/movie/tt6263850</p>
                                                <p>https://player.vidzee.wtf/embed/movie/533535</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="card">
                                        <div class="card-header p-2">
                                            <h5 class="mb-0"><button class="btn btn-card w-100 text-left" type="button" data-target="#api-episode" aria-controls="api-episode"><b>TV Shows Episode Embed URL</b></button></h5></div>
                                        <div id="api-episode" aria-labelledby="api-episode" data-parent="#api-episode">
                                            <div class="card-body">
                                                <div class="copy-quote mb-2 d-flex align-items-center">
                                                    <h6 class="mr-2 my-0 ">Endpoint</h6>
                                                    <div class="copy-text">
                                                        <input type="text" class="text" readonly="" value="https://player.vidzee.wtf/embed/tv/{id}/{season}/{episode}">
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>
                                                <h6>Valid parameters:</h6>
                                                <p>-
                                                    <!-- -->{id}
                                                    <!-- --><span class="text-danger">required</span> - from <a href="https://imdb.com">imdb.com</a> or <a href="https://themoviedb.com">themoviedb.com</a>, imdb id must have <b class="text-warning">tt</b> prefix.</p>
                                                <p>-
                                                    <!-- -->{season}
                                                    <!-- --><span class="text-danger">required</span> - the season number</p>
                                                <p>-
                                                    <!-- -->{episode}
                                                    <!-- --><span class="text-danger">required</span> - the episode number</p>
                                                
                                                <h6>Examples</h6>
                                                <p>https://player.vidzee.wtf/embed/tv/tt4052886/1/5</p>
                                                <p>https://player.vidzee.wtf/embed/tv/63147/1/5</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="card">
                                        <div class="card-header p-2">
                                            <h5 class="mb-0"><button class="btn btn-card w-100 text-left" type="button" data-target="#api-4k" aria-controls="api-4k"><b>4K Movie Embed URL</b></button></h5></div>
                                        <div id="api-4k" aria-labelledby="api-4k" data-parent="#api-4k">
                                            <div class="card-body">
                                                <div class="copy-quote mb-2 d-flex align-items-center">
                                                    <h6 class="mr-2 my-0 ">Endpoint</h6>
                                                    <div class="copy-text">
                                                        <input type="text" class="text" readonly="" value="https://player.vidzee.wtf/embed/movie/4k/{id}">
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>
                                                <h6>Valid parameters:</h6>
                                                <p>-
                                                    <!-- -->{id}
                                                    <!-- --><span class="text-danger">required</span> - from <a href="https://imdb.com" target="_blank">imdb.com</a> or <a href="https://themoviedb.com" target="_blank">themoviedb.com</a>, imdb id must have <b class="text-warning">tt</b>                                                    prefix.</p>
                                                
                                                <h6>Examples</h6>
                                                <p>https://player.vidzee.wtf/embed/movie/4k/tt1375666</p>
                                                <p>https://player.vidzee.wtf/embed/movie/4k/533535</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="card">
                                        <div class="card-header p-2">
                                            <h5 class="mb-0"><button class="btn btn-card w-100 text-left" type="button" data-target="#api-watch-progress" aria-controls="api-watch-progress"><b>Watch Progress - Continue Watching Feature</b></button></h5>
                                        </div>
                                        <div id="api-watch-progress" aria-labelledby="api-watch-progress" data-parent="#api-watch-progress">
                                            <div class="card-body">
                                                <p>Track your users' watch progress across movies and TV shows. This feature enables "Continue Watching" functionality on your website.</p>
                                                
                                                <h6>1. Add Event Listener</h6>
                                                <p>Add this script where your iframe is located. For React/Next.js applications, place it in a useEffect hook.</p>
                                                <div class="copy-quote mb-2">
                                                    <h6 class="mr-2 my-0">Script</h6>
                                                    <div class="copy-text">
                                                        <div class="code-example-box">
                                                            <pre><code><span class="keyword">window</span>.<span class="function">addEventListener</span>(<span class="string">'message'</span>, (<span class="property">event</span>) => {
    <span class="keyword">if</span> (<span class="property">event</span>.<span class="property">origin</span> !== <span class="string">'https://vidzee.wtf'</span>) <span class="keyword">return</span>;
    
    <span class="keyword">if</span> (<span class="property">event</span>.<span class="property">data</span>?.<span class="property">type</span> === <span class="string">'MEDIA_DATA'</span>) {
        <span class="keyword">const</span> <span class="property">mediaData</span> = <span class="property">event</span>.<span class="property">data</span>.<span class="property">data</span>;
        <span class="property">localStorage</span>.<span class="function">setItem</span>(<span class="string">'vidZeeProgress'</span>, <span class="property">JSON</span>.<span class="function">stringify</span>(<span class="property">mediaData</span>));
    }
});</code></pre>
                                                        </div>
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>

                                                <h6>2. Stored Data Structure</h6>
                                                <p>The data is stored in localStorage and contains:</p>
                                                <ul>
                                                    <li>Movie/Show details (title, poster, etc.)</li>
                                                    <li>Watch progress (time watched, duration)</li>
                                                    <li>Last watched episode for TV shows</li>
                                                    <li>Episode-specific progress for shows</li>
                                                </ul>
                                                <div class="copy-quote mb-2">
                                                    <h6 class="mr-2 my-0">Example Data Structure</h6>
                                                    <div class="copy-text">
                                                        <div class="code-example-box">
                                                            <pre><code>{
    <span class="string">"76479"</span>: {
        <span class="property">id</span>: <span class="number">76479</span>,
        <span class="property">type</span>: <span class="string">"tv"</span>,
        <span class="property">title</span>: <span class="string">"The Boys"</span>,
        <span class="property">poster_path</span>: <span class="string">"/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg"</span>,
        <span class="property">progress</span>: {
            <span class="property">watched</span>: <span class="number">31.435372</span>,
            <span class="property">duration</span>: <span class="number">3609.867</span>
        },
        <span class="property">last_season_watched</span>: <span class="string">"1"</span>,
        <span class="property">last_episode_watched</span>: <span class="string">"1"</span>,
        <span class="property">show_progress</span>: {
            <span class="string">"s1e1"</span>: {
                <span class="property">season</span>: <span class="string">"1"</span>,
                <span class="property">episode</span>: <span class="string">"1"</span>,
                <span class="property">progress</span>: {
                    <span class="property">watched</span>: <span class="number">31.435372</span>,
                    <span class="property">duration</span>: <span class="number">3609.867</span>
                }
            }
        }
    },
    <span class="string">"786892"</span>: {
        <span class="property">id</span>: <span class="number">786892</span>,
        <span class="property">type</span>: <span class="string">"movie"</span>,
        <span class="property">title</span>: <span class="string">"Furiosa: A Mad Max Saga"</span>,
        <span class="property">poster_path</span>: <span class="string">"/iADOJ8Zymht2JPMoy3R7xceZprc.jpg"</span>,
        <span class="property">backdrop_path</span>: <span class="string">"/wNAhuOZ3Zf84jCIlrcI6JhgmY5q.jpg"</span>,
        <span class="property">progress</span>: {
            <span class="property">watched</span>: <span class="number">8726.904767</span>,
            <span class="property">duration</span>: <span class="number">8891.763</span>
        },
        <span class="property">last_updated</span>: <span class="number">1725723972695</span>
    }
}</code></pre>
                                                        </div>
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="card">
                                        <div class="card-header p-2">
                                            <h5 class="mb-0"><button class="btn btn-card w-100 text-left" type="button" data-target="#api-player-events" aria-controls="api-player-events"><b>Player Event Tracking</b></button></h5>
                                        </div>
                                        <div id="api-player-events" aria-labelledby="api-player-events" data-parent="#api-player-events">
                                            <div class="card-body">
                                                <p>Listen to player events to track user interactions and video playback states. Events are sent via postMessage to the parent window.</p>
                                                
                                                <h6>Available Events</h6>
                                                <ul>
                                                    <li><b>play</b> - Triggered when video starts playing</li>
                                                    <li><b>pause</b> - Triggered when video is paused</li>
                                                    <li><b>seeked</b> - Triggered when user seeks to a different timestamp</li>
                                                    <li><b>ended</b> - Triggered when video playback ends</li>
                                                    <li><b>timeupdate</b> - Triggered periodically during playback</li>
                                                </ul>

                                                <h6>Event Data Structure</h6>
                                                <div class="copy-quote mb-2">
                                                    <h6 class="mr-2 my-0">Event Object</h6>
                                                    <div class="copy-text">
                                                        <div class="code-example-box">
                                                            <pre><code>{
    <span class="property">type</span>: <span class="string">"PLAYER_EVENT"</span>,
    <span class="property">data</span>: {
        <span class="property">event</span>: <span class="string">"play"</span> | <span class="string">"pause"</span> | <span class="string">"seeked"</span> | <span class="string">"ended"</span> | <span class="string">"timeupdate"</span>,
        <span class="property">currentTime</span>: <span class="keyword">number</span>,
        <span class="property">duration</span>: <span class="keyword">number</span>,
        <span class="property">mtmdbId</span>: <span class="keyword">number</span>,
        <span class="property">mediaType</span>: <span class="string">"movie"</span> | <span class="string">"tv"</span>,
        <span class="property">season</span>?: <span class="keyword">number</span>,
        <span class="property">episode</span>?: <span class="keyword">number</span>
    }
}</code></pre>
                                                        </div>
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>

                                                <h6>Implementation Example</h6>
                                                <div class="copy-quote mb-2">
                                                    <div class="copy-text">
                                                        <div class="code-example-box">
                                                            <pre><code><span class="keyword">window</span>.<span class="function">addEventListener</span>(<span class="string">'message'</span>, (<span class="property">event</span>) => {
    <span class="keyword">if</span> (<span class="property">event</span>.<span class="property">origin</span> !== <span class="string">'https://vidzee.wtf'</span>) <span class="keyword">return</span>;
    
    <span class="keyword">if</span> (<span class="property">event</span>.<span class="property">data</span>?.<span class="property">type</span> === <span class="string">'PLAYER_EVENT'</span>) {
        <span class="keyword">const</span> { <span class="property">event</span>: <span class="property">eventType</span>, <span class="property">currentTime</span>, <span class="property">duration</span> } = <span class="property">event</span>.<span class="property">data</span>.<span class="property">data</span>;
        <span class="comment">// Handle the event</span>
        <span class="property">console</span>.<span class="function">log</span>(<span class="string">`Player ${eventType} at ${currentTime}s of ${duration}s`</span>);
    }
});</code></pre>
                                                        </div>
                                                        <button class="btn"><i class="bi bi-clipboard-fill"></i></button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
            <footer class="py-3" id="footer">
                <div class="container">
                    <div class="d-flex flex-wrap flex-sm-nowrap justify-content-center justify-content-sm-between mt-3 mb-2"><span> <!-- -->2025<!-- --> VidZee. All rights reserved.</span></div>
                </div>
            </footer>
            <style data-emotion="css doyngf">
                .css-doyngf{position:fixed;bottom:3.5rem;width:100%;z-index:999;}
            </style>
            <div class="MuiBox-root css-doyngf">
                <style data-emotion="css 79elbk">
                    .css-79elbk{position:relative;}
                </style>
                <div class="MuiBox-root css-79elbk">
                    <style data-emotion="css zlaikk">
                        .css-zlaikk{right:1rem;overflow:hidden;position:absolute;border:1px solid hsl(240 3.7% 15.9%);border-radius:calc(0.5rem - 2px);width:2.5rem;height:2.5rem;background-image:linear-gradient(to bottom, #334155, #1e293b);}.css-zlaikk:before{content:"";-webkit-animation:border-spin 2s linear infinite;animation:border-spin 2s linear infinite;background:conic-gradient(#7f00fe 0deg,#ffe600 120deg,transparent 100deg);position:absolute;left:-25%;top:-25%;height:150%;width:150%;}@-webkit-keyframes border-spin{100%{-webkit-transform:rotate(-1turn);-moz-transform:rotate(-1turn);-ms-transform:rotate(-1turn);transform:rotate(-1turn);}}@keyframes border-spin{100%{-webkit-transform:rotate(-1turn);-moz-transform:rotate(-1turn);-ms-transform:rotate(-1turn);transform:rotate(-1turn);}}
                    </style>
                    <a class="MuiBox-root css-zlaikk" href="https://t.me/FlickyStream" target="_blank">
                        <style data-emotion="css 1nmgdbm">
                            .css-1nmgdbm{display:-webkit-box;display:-webkit-flex;display:-ms-flexbox;display:flex;-webkit-align-items:center;-webkit-box-align:center;-ms-flex-align:center;align-items:center;-webkit-box-pack:center;-ms-flex-pack:center;-webkit-justify-content:center;justify-content:center;position:absolute;top:1px;left:1px;width:calc(100% - 2px);height:calc(100% - 2px);border-radius:.25rem;background-color:hsl(240 10% 3.9%);}
                        </style>
                        <div class="MuiBox-root css-1nmgdbm">
                            <i class="fa-brands fa-telegram" style="font-size: 1em; color: currentColor;"></i>
                        </div>
                    </a>
                </div>
            </div>
        </div>
    </div>
    
    <script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{}},"page":"/","query":{},"buildId":"8jPyeiYR61je-PAgdZRy1","nextExport":true,"autoExport":true,"isFallback":false,"scriptLoader":[]}</script>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            const movieBtn = document.querySelector('button[type="movie"]');
            const seriesBtn = document.querySelector('button[type="tv"]');
            const fourKBtn = document.querySelector('button[type="4k"]');
            const inputsDiv = document.querySelector('#inputs');
            const embedInput = document.querySelector('#embed');
            const iframe = document.querySelector('.player-main iframe');
            const idInput = document.querySelector('#id');
            const seasonInput = document.querySelector('#season');
            const episodeInput = document.querySelector('#episode');

            seasonInput.style.display = 'none';
            episodeInput.style.display = 'none';

            movieBtn.addEventListener('click', function() {
                movieBtn.classList.add('active');
                seriesBtn.classList.remove('active');
                fourKBtn.classList.remove('active');
                seasonInput.style.display = 'none';
                episodeInput.style.display = 'none';
                idInput.value = '1064213';
                const movieId = idInput.value;
                embedInput.value = `https://player.vidzee.wtf/embed/movie/${movieId}`;
                iframe.src = `https://player.vidzee.wtf/embed/movie/${movieId}`;
            });

            seriesBtn.addEventListener('click', function() {
                seriesBtn.classList.add('active');
                movieBtn.classList.remove('active');
                fourKBtn.classList.remove('active');
                seasonInput.style.display = 'block';
                episodeInput.style.display = 'block';
                idInput.value = '1399';
                const id = idInput.value;
                const season = seasonInput.value || '1';
                const episode = episodeInput.value || '1';
                embedInput.value = `https://player.vidzee.wtf/embed/tv/${id}/${season}/${episode}`;
                iframe.src = `https://player.vidzee.wtf/embed/tv/${id}/${season}/${episode}`;
            });

            fourKBtn.addEventListener('click', function() {
                fourKBtn.classList.add('active');
                movieBtn.classList.remove('active');
                seriesBtn.classList.remove('active');
                seasonInput.style.display = 'none';
                episodeInput.style.display = 'none';
                idInput.value = '533535';
                const movieId = idInput.value;
                embedInput.value = `https://player.vidzee.wtf/embed/movie/4k/${movieId}`;
                iframe.src = `https://player.vidzee.wtf/embed/movie/4k/${movieId}`;
            });

            const inputs = document.querySelectorAll('#inputs input');
            inputs.forEach(input => {
                input.addEventListener('change', function() {
                    if (seriesBtn.classList.contains('active')) {
                        const id = idInput.value || '1399';
                        const season = seasonInput.value || '1';
                        const episode = episodeInput.value || '1';
                        embedInput.value = `https://player.vidzee.wtf/embed/tv/${id}/${season}/${episode}`;
                        iframe.src = `https://player.vidzee.wtf/embed/tv/${id}/${season}/${episode}`;
                    } else if (fourKBtn.classList.contains('active')) {
                        const movieId = idInput.value || '533535';
                        embedInput.value = `https://player.vidzee.wtf/embed/movie/4k/${movieId}`;
                        iframe.src = `https://player.vidzee.wtf/embed/movie/4k/${movieId}`;
                    } else {
                        const movieId = idInput.value || '1064213';
                        embedInput.value = `https://player.vidzee.wtf/embed/movie/${movieId}`;
                        iframe.src = `https://player.vidzee.wtf/embed/movie/${movieId}`;
                    }
                });
            });
        });
    </script>
</body>
</html>