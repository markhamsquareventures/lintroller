<?php

use App\Models\Post;

foreach ([1, 2] as $id) {
    Post::find($id);
}
