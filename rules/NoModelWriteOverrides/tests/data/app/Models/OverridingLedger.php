<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OverridingLedger extends Model
{
    public function save(array $options = []): bool
    {
        return parent::save($options);
    }

    public function Update(array $attributes = [], array $options = []): bool
    {
        return parent::update($attributes, $options);
    }

    public function delete()
    {
        return parent::delete();
    }

    public function fill(array $attributes)
    {
        return parent::fill($attributes);
    }

    public function forceFill(array $attributes)
    {
        return parent::forceFill($attributes);
    }

    public function push()
    {
        return parent::push();
    }

    public function touch($attribute = null)
    {
        return parent::touch($attribute);
    }

    public function increment($column, $amount = 1, array $extra = [])
    {
        return parent::increment($column, $amount, $extra);
    }

    public function decrement($column, $amount = 1, array $extra = [])
    {
        return parent::decrement($column, $amount, $extra);
    }

    public function forceDelete()
    {
        return parent::forceDelete();
    }

    public function restore()
    {
        return parent::restore();
    }

    public function saveQuietly(array $options = [])
    {
        return parent::saveQuietly($options);
    }

    public function updateQuietly(array $attributes = [], array $options = [])
    {
        return parent::updateQuietly($attributes, $options);
    }

    public function deleteQuietly()
    {
        return parent::deleteQuietly();
    }

    public function restoreQuietly()
    {
        return parent::restoreQuietly();
    }

    public function saveOrFail(array $options = [])
    {
        return parent::saveOrFail($options);
    }

    public function updateOrFail(array $attributes = [], array $options = [])
    {
        return parent::updateOrFail($attributes, $options);
    }

    public function deleteOrFail()
    {
        return parent::deleteOrFail();
    }
}
