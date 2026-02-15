@extends('layouts.app')
@section('content')
    <div class="content-heading">
        <div>
            Vector Maps
            <small>Resolution independent maps</small>
        </div>
    </div>
    <div data-vector-map="" data-height="700" data-map-name="world_mill_en"></div>
@endsection
@section('styles')@endsection
@section('scripts')
    <script src="{{ mix('/js/vector.map.js') }}"></script>
    <script src="{{ mix('/js/vector.map.demo.js') }}"></script>
@endsection
