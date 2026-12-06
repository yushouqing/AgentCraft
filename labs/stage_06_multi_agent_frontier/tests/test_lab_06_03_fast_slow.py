from stage_06_multi_agent_frontier.fast_slow_multimodal import FastSlowStreamingController


def test_fast_slow_decoupling_meets_300ms_sla_and_handles_barge_in_without_killing_slow_audit():
    ctrl = FastSlowStreamingController(fast_first_chunk_ms=180)
    ack = ctrl.start_fast_acknowledgement("帮我查一下我的跨国订单为什么还没清关")
    assert ack["within_sla"] is True
    assert ctrl.speaking is True

    barge = ctrl.handle_user_barge_in("对了顺便帮我改一下收货电话")
    assert barge["interrupted_tts"] is True
    assert barge["speaking"] is False
    assert barge["background_still_running"] is True

    status_xml = ctrl.inject_slow_thinker_result("清关已放行，预计明日送达")
    assert "<background_status" in status_xml
    assert "清关已放行" in status_xml
