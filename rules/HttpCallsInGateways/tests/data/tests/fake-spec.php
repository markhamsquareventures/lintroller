<?php

use Illuminate\Support\Facades\Http;

Http::fake();
Http::get('https://example.com');
